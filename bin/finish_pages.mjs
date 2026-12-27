#!/usr/bin/env node
import { constants, copyFile, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const site = "https://maps.mypreflight.io";
const directory = "build/client";
const canonicalLink = /<link rel="canonical" href="([^"]+)"/;

const entries = await readdir(directory, { withFileTypes: true });
const codes = entries.filter((entry) => entry.isDirectory() && /^[A-Z0-9]{3,4}$/.test(entry.name)).map(({ name }) => name);

/** GitHub Pages answers /EPWA from EPWA.html, and redirects it to /EPWA/ when the page is a folder. */
async function flatten(page) {
  await rename(join(directory, page, "index.html"), join(directory, `${page}.html`));
  await rm(join(directory, page), { recursive: true });
}

/** GitHub Pages tells /EPWA from /epwa. The copy names /EPWA as its address, so search engines count the two as one page. */
async function answerInLowerCase(code) {
  try {
    await copyFile(
      join(directory, `${code}.html`),
      join(directory, `${code.toLowerCase()}.html`),
      constants.COPYFILE_EXCL,
    );
  } catch (error) {
    if (error.code !== "EEXIST") throw error; // A disk that ignores case, as on a Mac, already answers it.
  }
}

async function canonicalOf(page) {
  const address = (await readFile(join(directory, page), "utf8")).match(canonicalLink)?.[1];
  if (address === undefined) throw new Error(`${page} names no canonical address`);
  return address;
}

await Promise.all(["embed", "auth/callback", ...codes].map(flatten));
await Promise.all(entries.filter(({ name }) => name.endsWith(".data")).map(({ name }) => rm(join(directory, name))));

const addresses = new Set(await Promise.all(["index.html", ...codes.map((code) => `${code}.html`)].map(canonicalOf)));
const airports = [...addresses].filter((address) => address !== `${site}/`).toSorted();
const missing = airports.filter((address) => !codes.includes(address.slice(site.length + 1)));
if (missing.length > 0) throw new Error(`No page answers at ${missing.join(", ")}`);

const urls = [`${site}/`, ...airports].map((address) => `  <url><loc>${address}</loc></url>`);
await writeFile(
  join(directory, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);

await Promise.all(codes.map(answerInLowerCase));

/** Any other address, such as an airport added since, opens the site from this page. */
await copyFile(join(directory, "__spa-fallback.html"), join(directory, "404.html"));
console.log(`${codes.length} pages for ${airports.length} airports, and a sitemap of ${urls.length} addresses.`);
