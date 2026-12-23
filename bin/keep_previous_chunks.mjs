#!/usr/bin/env node
import { readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [buildDirectory, liveOrigin, retentionDays = "30"] = process.argv.slice(2);

if (!buildDirectory || !liveOrigin) {
  console.error("Usage: node bin/keep_previous_chunks.mjs <build directory> <live origin> [retention days]");
  process.exit(1);
}

const historyFile = "chunk-history.json";
const assetsDirectory = join(buildDirectory, "assets");
const chunkName = /^[\w.-]+\.(?:m?js|css)$/;
const assetReference = /(?<![\w.-])(?:assets|\.)\/([\w.-]+\.(?:m?js|css))/g;
const retentionMs = Number(retentionDays) * 24 * 60 * 60 * 1000;
const downloadsAtOnce = 8;
const attempts = 5;
const now = new Date();

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchLive(path, { fresh = false } = {}) {
  const url = new URL(path, liveOrigin);
  if (fresh) {
    url.searchParams.set("at", String(now.getTime()));
  }
  let failure;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.status === 404) {
        return null;
      }
      if (response.ok) {
        return response;
      }
      failure = `answered ${response.status}`;
    } catch (error) {
      failure = `failed: ${error.message}`;
    }
    if (attempt < attempts) {
      await pause(500 * 2 ** attempt);
    }
  }
  throw new Error(`${url} ${failure} ${attempts} times`);
}

function referencedChunks(text) {
  return [...text.matchAll(assetReference)].map(([, name]) => name);
}

async function chunksOfLiveBuild() {
  const shell = await fetchLive("/", { fresh: true });
  const found = new Set(shell ? referencedChunks(await shell.text()) : []);
  const queue = [...found];
  while (queue.length > 0) {
    const texts = await Promise.all(
      queue.splice(0, downloadsAtOnce).map(async (name) => (await fetchLive(`/assets/${name}`))?.text() ?? ""),
    );
    for (const name of texts.flatMap(referencedChunks)) {
      if (!found.has(name)) {
        found.add(name);
        queue.push(name);
      }
    }
  }
  return [...found];
}

async function liveHistory() {
  const response = await fetchLive(`/${historyFile}`, { fresh: true });
  if (response) {
    return response.json();
  }
  const chunks = await chunksOfLiveBuild();
  console.log(`No ${historyFile} on ${liveOrigin}; starting from the ${chunks.length} chunks the live build loads.`);
  return Object.fromEntries(chunks.map((name) => [name, now.toISOString()]));
}

async function download(name) {
  const response = await fetchLive(`/assets/${name}`);
  if (!response || response.headers.get("content-type")?.startsWith("text/html")) {
    return 0;
  }
  const body = Buffer.from(await response.arrayBuffer());
  await writeFile(join(assetsDirectory, name), body, { flag: "wx" });
  return body.length;
}

async function inBatches(items, run) {
  const results = [];
  for (let index = 0; index < items.length; index += downloadsAtOnce) {
    results.push(...(await Promise.all(items.slice(index, index + downloadsAtOnce).map(run))));
  }
  return results;
}

const builtChunks = new Set((await readdir(assetsDirectory)).filter((name) => chunkName.test(name)));
const previous = Object.entries(await liveHistory()).filter(
  ([name, shippedAt]) => chunkName.test(name) && !builtChunks.has(name) && !Number.isNaN(Date.parse(shippedAt)),
);
const recent = previous.filter(([, shippedAt]) => now.getTime() - Date.parse(shippedAt) <= retentionMs);
const sizes = await inBatches(recent, ([name]) => download(name));
const kept = recent.filter((_, index) => sizes[index] > 0);

const history = Object.fromEntries(
  [...[...builtChunks].map((name) => [name, now.toISOString()]), ...kept].sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(join(buildDirectory, historyFile), `${JSON.stringify(history, null, 1)}\n`);

const keptBytes = sizes.reduce((total, size) => total + size, 0);
const builtBytes = (await Promise.all([...builtChunks].map((name) => stat(join(assetsDirectory, name))))).reduce(
  (total, file) => total + file.size,
  0,
);
console.log(
  [
    `This build: ${builtChunks.size} chunks, ${(builtBytes / 1e6).toFixed(1)} MB.`,
    `Kept from builds of the last ${retentionDays} days: ${kept.length} chunks, ${(keptBytes / 1e6).toFixed(1)} MB.`,
    `Dropped: ${previous.length - recent.length} older, ${recent.length - kept.length} the live site no longer serves.`,
  ].join("\n"),
);
