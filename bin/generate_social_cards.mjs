#!/usr/bin/env node
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const directory = "build/client";
const site = "https://maps.mypreflight.io";
const api = "https://api.mypreflight.io";
const output = join(directory, "social");
const siteCard = "maps.jpg";
const drawnFile = "cards.json";

/** Raise it when the card or the renderer changes how an airport looks, so every card is drawn again. */
const design = 1;

/** Codes given on the command line draw only those airports, to look at a change. */
const wanted = process.argv.slice(2);
const pagesAtOnce = 4;
const attempts = 2;
const card = { width: 1200, height: 630 };
const map = { width: 700, height: 630 };
/** The site keeps this much of a wide window for its panel, and centres the airport in the rest. */
const panel = 376;
const contentTypes = {
  css: "text/css",
  html: "text/html",
  js: "text/javascript",
  json: "application/json",
  mjs: "text/javascript",
  svg: "image/svg+xml",
};

const logo = await readFile("app/assets/logo.svg", "base64");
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

/** The built site answers under its own address. */
async function serveBuild(context) {
  await context.route(`${site}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = /\.\w+$/.test(pathname) ? pathname : `${pathname}.html`;
    try {
      const body = await readFile(join(directory, file));
      await route.fulfill({ body, contentType: contentTypes[file.split(".").pop()] ?? "application/octet-stream" });
    } catch {
      await route.fulfill({ status: 404, body: "" });
    }
  });
}

/** Cloudflare keeps what the live site reads for an hour or more. Read from here, the API answers with the data of now. */
async function serveFreshData(context) {
  await context.route(`${api}/**`, async (route) => {
    const response = await fetch(route.request().url());
    const body = Buffer.from(await response.arrayBuffer());
    const headers = { "access-control-allow-origin": "*", "content-type": "application/json" };
    await route.fulfill({ status: response.status, headers, body });
  });
}

/** Drawing an airport is not a visit, so the visitor counter never loads here. */
async function blockVisitorCounter(context) {
  await context.route("https://static.cloudflareinsights.com/**", (route) => route.abort());
}

function cardPage({ heading, codes, text, picture }) {
  const headingSize = heading.length > 30 ? 40 : heading.length > 20 ? 46 : 54;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&family=Roboto+Mono:wght@500&display=block">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: ${card.width}px; height: ${card.height}px; display: flex; background: #030712; color: #d1d5db; font-family: "Noto Sans", sans-serif; }
  .text { width: ${card.width - map.width}px; padding: 56px 36px 56px 64px; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 14px; font-size: 30px; line-height: 1; color: #8da2fb; }
  .brand img { height: 38px; }
  .brand span { color: #9ca3af; font-size: 24px; margin-left: 2px; }
  h1 { margin-top: auto; font-size: ${headingSize}px; line-height: 1.14; letter-spacing: -0.02em; color: #fff; text-wrap: balance; }
  .codes { margin-top: 22px; font: 500 34px/1 "Roboto Mono", monospace; color: #8da2fb; }
  .subject { margin-top: 20px; font-size: 24px; line-height: 1.4; }
  .use { margin-top: auto; font-size: 20px; line-height: 1.5; color: #9ca3af; }
  .map { position: relative; width: ${map.width}px; height: ${map.height}px; }
  .map img { display: block; width: 100%; height: 100%; }
  .map p { position: absolute; right: 0; bottom: 0; padding: 3px 9px; border-top-left-radius: 6px; background: #ffffffd9; color: #4b5563; font-size: 14px; }
</style></head><body>
<div class="text">
  <div class="brand"><img src="data:image/svg+xml;base64,${logo}" alt=""><div>my<b>preflight</b></div><span>Maps</span></div>
  <h1>${escaped(heading)}</h1>
  ${codes === null ? "" : `<p class="codes">${escaped(codes)}</p>`}
  <p class="subject">${escaped(text)}</p>
  <p class="use">${codes === null ? "maps.mypreflight.io" : "Airport map for flight simulation"}</p>
</div>
<div class="map"><img src="data:image/png;base64,${picture}" alt=""><p>© OpenStreetMap contributors</p></div>
</body></html>`;
}

async function photographMap(page, code) {
  await page.setViewportSize({ width: panel + map.width, height: map.height });
  await page.goto(`${site}/${code}`);
  await page.locator(".airport-chart fieldset").waitFor({ timeout: 45_000 });
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: "main > *, .leaflet-container > :not(.leaflet-map-pane) { visibility: hidden !important; } main > .leaflet-container { visibility: visible !important; }" });
  await page.waitForTimeout(500);
  return (await page.screenshot({ clip: { x: panel, y: 0, ...map } })).toString("base64");
}

async function draw(context, { code, file, ...words }) {
  const page = await context.newPage();
  try {
    const picture = await photographMap(page, code);
    await page.setViewportSize(card);
    await page.setContent(cardPage({ ...words, picture }), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(output, file), type: "jpeg", quality: 86 });
  } finally {
    await page.close();
  }
}

async function withBrowser(run) {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", serviceWorkers: "block" });
    await serveBuild(context);
    await serveFreshData(context);
    await blockVisitorCounter(context);
    await run(context);
  } finally {
    await browser.close();
  }
}

await mkdir(output, { recursive: true });

if (wanted.includes("--site")) {
  await withBrowser((context) =>
    draw(context, {
      code: "EHAM",
      file: siteCard,
      heading: "Airport maps for flight simulation",
      codes: null,
      text: "Runways, taxiways, terminals, stands and gates, drawn like a printed chart.",
    }),
  );
  await copyFile(join(output, siteCard), join("public/social", siteCard));
  process.exit(0);
}

/** What a card shows. While it stays the same, the card the live site has is used again. */
async function fingerprint({ id, icaoCode, iataCode, name, city, country }) {
  const { lastDataUpdate } = await fetchJson(`${api}/api/v1/airport/${id}`);
  const shown = [design, icaoCode, iataCode, name, city.name, country.name, lastDataUpdate];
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
      const { icaoCode: code, iataCode, name, city, country } = airport;
      const words = { heading: name, codes: [code, iataCode].filter(Boolean).join(" · "), text: `${city.name}, ${country.name}` };
      for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
          await draw(context, { code, file, ...words });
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
