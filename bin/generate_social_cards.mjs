#!/usr/bin/env node
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { colours, drawAirport } from "./draw_airport.mjs";

const directory = "build/client";
const site = "https://maps.mypreflight.io";
const api = "https://api.mypreflight.io";
const output = join(directory, "social");
const siteCard = "maps.jpg";
const drawnFile = "cards.json";

/** Raise it when the picture changes how an airport looks, so every one is drawn again. */
const design = 3;

/** Codes given on the command line draw only those airports, to look at a change. */
const wanted = process.argv.slice(2);
const pagesAtOnce = 6;
const attempts = 2;
const card = { width: 1200, height: 630 };
/** Where the runways and aprons stand: beside the words, with room for the runway numbers around them. */
const airportBox = { x: 712, y: 66, width: 420, height: 498 };
const nameSize = { largest: 84, smallest: 40 };

const pin = await readFile("app/assets/pin.svg", "base64");
const escaped = (text) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

async function inParallel(items, count, run) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: count }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await run(item);
    }),
  );
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

/** A slash stays with the word before it, so no line starts with one. */
const tied = (name) => name.replaceAll(" / ", "\u00a0/ ");
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The city is left out where the airport's name already says it. */
function placeOf({ name, city, country }) {
  return plain(name).includes(plain(city.name)) ? country.name : `${city.name}, ${country.name}`;
}

function cardPage({ heading, code, place, picture }) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&family=Roboto+Mono:wght@700&display=block">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: ${card.width}px; height: ${card.height}px; overflow: hidden; background: ${colours.light.land}; color: #374151; font-family: "Noto Sans", sans-serif; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .brand { position: absolute; top: 48px; left: 56px; display: flex; align-items: center; gap: 18px; font-size: 40px; line-height: 1; }
  .brand img { height: 64px; }
  .brand span { color: #6b7280; }
  .words { position: absolute; top: 144px; bottom: 48px; left: 56px; width: 568px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; }
  .words > * { flex: none; }
  .code { display: flex; align-items: center; height: 172px; margin-bottom: 22px; padding: 0 30px; border-radius: 18px; background: #5850ec; color: #ffffff; font: 700 150px/1 "Roboto Mono", monospace; letter-spacing: -0.035em; }
  h1 { max-width: 100%; font-size: ${nameSize.largest}px; line-height: 1.08; letter-spacing: -0.025em; color: #111827; }
  .place { margin-top: 12px; font-size: 40px; line-height: 1.2; }
</style></head><body>
${picture}
<div class="brand"><img src="data:image/svg+xml;base64,${pin}" alt=""><div>my<b>preflight</b> <span>Maps</span></div></div>
<div class="words">
  ${code === null ? "" : `<p class="code">${escaped(code)}</p>`}
  <h1>${escaped(tied(heading))}</h1>
  ${place === null ? "" : `<p class="place">${escaped(place)}</p>`}
</div>
</body></html>`;
}

/** Runs in the card: sets the name as large as its column allows, without breaking a word. */
function fitName({ largest, smallest }) {
  const words = document.querySelector(".words");
  const name = document.querySelector("h1");
  const fits = () => name.scrollWidth <= words.clientWidth && words.scrollHeight <= words.clientHeight;
  // Words set from the bottom would overflow at the top, which scrollHeight leaves out.
  words.style.justifyContent = "flex-start";
  let size = largest;
  for (name.style.fontSize = `${size}px`; !fits() && size > smallest; name.style.fontSize = `${size}px`) size -= 2;
  const fitted = fits();
  words.style.justifyContent = "";
  return fitted;
}

/** Read from here, the API answers with the data of now. Cloudflare keeps what the live site reads for an hour or more. */
async function drawingOf({ id }) {
  const read = (path) => fetchJson(`${api}/api/v1/airport/${id}${path}`);
  const [airport, runways, terminals, ground] = await Promise.all(["", "/runway", "/terminal", "/ground-map"].map(read));
  const drawing = drawAirport({ airport, runways, terminals, ground }, airportBox);
  return `<svg viewBox="0 0 ${card.width} ${card.height}">${drawing}</svg>`;
}

async function draw(context, { file, ...words }) {
  const page = await context.newPage();
  try {
    await page.setContent(cardPage(words), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(fitName, nameSize))) console.warn(`::warning::The name on ${file} doesn't fit.`);
    await page.screenshot({ path: join(output, file), type: "jpeg", quality: 88 });
  } finally {
    await page.close();
  }
}

async function withBrowser(run) {
  const browser = await chromium.launch();
  try {
    await run(await browser.newContext({ viewport: card }));
  } finally {
    await browser.close();
  }
}

await mkdir(output, { recursive: true });

if (wanted.includes("--site")) {
  const picture = await readFile("bin/assets/site-card.svg", "utf8");
  await withBrowser((context) =>
    draw(context, {
      picture,
      file: siteCard,
      heading: "Airport maps for flight simulation",
      code: null,
      place: null,
    }),
  );
  await copyFile(join(output, siteCard), join("public/social", siteCard));
  process.exit(0);
}

/** What a card shows. While it stays the same, the card the live site has is used again. */
async function fingerprint({ id, icaoCode, name, city, country }) {
  const { lastDataUpdate } = await fetchJson(`${api}/api/v1/airport/${id}`);
  const shown = [design, icaoCode, name, city.name, country.name, lastDataUpdate];
  return createHash("sha256").update(JSON.stringify(shown)).digest("hex").slice(0, 16);
}

async function reuse(file) {
  const response = await fetch(`${site}/social/${file}`, { cache: "no-store" });
  if (!response.ok || response.headers.get("content-type") !== "image/jpeg") return false;
  await writeFile(join(output, file), Buffer.from(await response.arrayBuffer()));
  return true;
}

const built = new Set(await readdir(directory));
const airports = (await fetchJson(`${api}/api/v1/airport/marker`)).filter(
  ({ icaoCode }) => built.has(`${icaoCode}.html`) && (wanted.length === 0 || wanted.includes(icaoCode)),
);
const live = await fetchJson(`${site}/social/${drawnFile}?at=${Date.now()}`).catch(() => ({}));
const drawn = {};
const waiting = [];

await inParallel(airports, 8, async (airport) => {
  const print = await fingerprint(airport);
  const file = `${airport.icaoCode}.jpg`;
  if (live[airport.icaoCode] === print && (await reuse(file))) drawn[airport.icaoCode] = print;
  else waiting.push({ airport, print, file });
});

const failed = [];
if (waiting.length > 0) {
  await withBrowser((context) =>
    inParallel(waiting, pagesAtOnce, async ({ airport, print, file }) => {
      const code = airport.icaoCode;
      const words = { heading: airport.name, code, place: placeOf(airport) };
      for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
          await draw(context, { file, picture: await drawingOf(airport), ...words });
          drawn[code] = print;
          return;
        } catch (error) {
          console.warn(`${code}: ${error.message.split("\n")[0]}`);
        }
      }
      await copyFile(join(output, siteCard), join(output, file));
      failed.push(code);
    }),
  );
}

/** A card that failed is left out, so the next build draws it. Until then its airport shows the site's card. */
await writeFile(join(output, drawnFile), JSON.stringify(Object.fromEntries(Object.entries(drawn).toSorted())));
const reused = airports.length - waiting.length;
console.log(`Cards: ${waiting.length - failed.length} drawn, ${reused} reused, ${failed.length} failed.`);
if (failed.length > 0) console.log(`::warning::No card for ${failed.join(", ")}`);
