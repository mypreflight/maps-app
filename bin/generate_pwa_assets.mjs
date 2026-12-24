#!/usr/bin/env node
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const splashDirectory = join(projectRoot, "public", "splash");
const iconDirectory = join(projectRoot, "public", "icons");
const publicDirectory = join(projectRoot, "public");

const brandIndigo = "#6875f5";

const maskableScale = 0.92;
const icoSizes = [16, 32, 48];

const fontStylesheetUrl = "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&display=block";
const woff2UserAgent =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36";

const renderConcurrency = 4;

async function subdirectories(directory) {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(directory, entry.name))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

async function resolveHeadlessShell() {
  if (process.env.CHROME_HEADLESS_SHELL !== undefined) {
    return process.env.CHROME_HEADLESS_SHELL;
  }

  const installRoots = [join(homedir(), ".cache", "puppeteer"), projectRoot];

  for (const installRoot of installRoots) {
    for (const version of await subdirectories(join(installRoot, "chrome-headless-shell"))) {
      for (const platform of await subdirectories(version)) {
        const binary = join(platform, "chrome-headless-shell");
        if (existsSync(binary)) {
          return binary;
        }
      }
    }
  }

  throw new Error(
    [
      "chrome-headless-shell not found. Install it with",
      "",
      "  npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/puppeteer",
      "",
      "or point CHROME_HEADLESS_SHELL at an existing binary. Full Chrome cannot be used here:",
      "its headless mode clamps narrow windows to a minimum width, which shifts the artwork off centre.",
    ].join("\n"),
  );
}

async function fetchLatinFontFaces() {
  const response = await fetch(fontStylesheetUrl, { headers: { "User-Agent": woff2UserAgent } });
  if (!response.ok) {
    throw new Error(`Google Fonts returned ${response.status} for the Noto Sans stylesheet.`);
  }

  const faces = (await response.text())
    .split("/*")
    .filter((block) => block.startsWith(" latin */"))
    .map((block) => ({
      weight: Number(block.match(/font-weight:\s*(\d+)/)?.[1]),
      source: block.match(/src:\s*url\((https:\/\/[^)]+\.woff2)\)/)?.[1],
    }))
    .filter(({ weight, source }) => Number.isFinite(weight) && source !== undefined);

  if (faces.length !== 2) {
    throw new Error(`Expected two latin Noto Sans faces in the Google Fonts stylesheet, found ${faces.length}.`);
  }

  const sources = [...new Set(faces.map(({ source }) => source))];
  const encoded = new Map(
    await Promise.all(
      sources.map(async (source) => {
        const font = await fetch(source);
        if (!font.ok) {
          throw new Error(`Google Fonts returned ${font.status} for ${source}.`);
        }

        return [source, Buffer.from(await font.arrayBuffer()).toString("base64")];
      }),
    ),
  );

  const declarations = sources.map((source) => {
    const weights = faces.filter((face) => face.source === source).map(({ weight }) => weight);
    const range = [Math.min(...weights), Math.max(...weights)];
    const weight = [...new Set(range)].join(" ");

    return [
      "@font-face{",
      'font-family:"Noto Sans";font-style:normal;font-stretch:100%;font-display:block;',
      `font-weight:${weight};`,
      `src:url(data:font/woff2;base64,${encoded.get(source)}) format("woff2")`,
      "}",
    ].join("");
  });

  return declarations.join("");
}

async function readSvgDataUri(...path) {
  const markup = await readFile(join(projectRoot, ...path), "utf8");
  return `data:image/svg+xml;base64,${Buffer.from(markup).toString("base64")}`;
}

function splashDocument({ runwayDataUri, wordmarkColor, nameColor, fontFaces }) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><style>
${fontFaces}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%}
body{position:relative;overflow:hidden;font-family:"Noto Sans",sans-serif;-webkit-font-smoothing:antialiased}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.wordmark{position:absolute;bottom:10vh;left:2rem;font-weight:400;font-size:1.75rem;line-height:2.25rem;color:${wordmarkColor}}
.wordmark b{font-weight:700}
.wordmark span{color:${nameColor}}
@media (min-width:768px){.wordmark{left:3rem;font-size:2.25rem;line-height:2.5rem}}
</style></head>
<body><img src="${runwayDataUri}" alt="">
<p class="wordmark">my<b>preflight</b> <span>Maps</span></p></body>
</html>`;
}

function iconDocument({ artDataUri, background = "transparent", scale = 1 }) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%}
body{display:flex;align-items:center;justify-content:center;background:${background}}
img{display:block;width:${scale * 100}%;height:${scale * 100}%}
</style></head>
<body><img src="${artDataUri}" alt=""></body>
</html>`;
}

/** An .ico holding PNGs: a 6-byte header, a 16-byte entry per picture, then the pictures. */
async function writeFaviconIco(directory) {
  const pictures = await Promise.all(icoSizes.map((size) => readFile(join(directory, `favicon-${size}.png`))));
  const header = Buffer.alloc(6 + 16 * pictures.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);

  let offset = header.length;
  for (const [index, picture] of pictures.entries()) {
    const entry = 6 + 16 * index;
    header.writeUInt8(icoSizes[index], entry);
    header.writeUInt8(icoSizes[index], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(picture.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += picture.length;
  }

  await writeFile(join(publicDirectory, "favicon.ico"), Buffer.concat([header, ...pictures]));
}

function readPngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function renderPng({ browser, profileDirectory, document, outputPath, width, height, ratio }) {
  const documentPath = join(profileDirectory, "page.html");
  await writeFile(documentPath, document, "utf8");

  await execFileAsync(browser, [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    "--default-background-color=00000000",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${profileDirectory}`,
    `--force-device-scale-factor=${ratio}`,
    `--window-size=${width},${height}`,
    `--screenshot=${outputPath}`,
    "--virtual-time-budget=2000",
    `file://${documentPath}`,
  ]);

  const rendered = readPngSize(await readFile(outputPath));
  const expected = { width: width * ratio, height: height * ratio };
  if (rendered.width !== expected.width || rendered.height !== expected.height) {
    throw new Error(
      `${outputPath} rendered at ${rendered.width}x${rendered.height}, expected ${expected.width}x${expected.height}.`,
    );
  }
}

async function runInPool(jobs, browser) {
  const queue = [...jobs];
  const workers = Array.from({ length: Math.min(renderConcurrency, queue.length) }, async () => {
    const profileDirectory = await mkdtemp(join(tmpdir(), "mypreflight-pwa-assets-"));

    try {
      for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
        await renderPng({ browser, profileDirectory, ...job });
        process.stdout.write(`  ${job.label}\n`);
      }
    } finally {
      await rm(profileDirectory, { recursive: true, force: true });
    }
  });

  await Promise.all(workers);
}

function splashJobs({ devices, runways, fontFaces }) {
  const themes = [
    {
      colorScheme: "light",
      runwayDataUri: runways.light,
      wordmarkColor: "#374151",
      nameColor: "#6b7280",
    },
    {
      colorScheme: "dark",
      runwayDataUri: runways.dark,
      wordmarkColor: "#ffffff",
      nameColor: "#9ca3af",
    },
  ];

  return devices.flatMap((device) =>
    themes.flatMap(({ colorScheme, runwayDataUri, wordmarkColor, nameColor }) =>
      ["portrait", "landscape"].map((orientation) => {
        const portrait = orientation === "portrait";
        const width = portrait ? device.width : device.height;
        const height = portrait ? device.height : device.width;
        const shortEdge = device.width * device.ratio;
        const longEdge = device.height * device.ratio;
        const fileName = portrait
          ? `${shortEdge}x${longEdge}-${colorScheme}.png`
          : `${longEdge}x${shortEdge}-${colorScheme}.png`;

        return {
          label: `${fileName.padEnd(22)} ${device.device}`,
          document: splashDocument({
            runwayDataUri,
            wordmarkColor,
            nameColor,
            fontFaces,
          }),
          outputPath: join(splashDirectory, fileName),
          width,
          height,
          ratio: device.ratio,
        };
      }),
    ),
  );
}

function iconJobs(artDataUri) {
  const icons = [
    { fileName: "maps-pin-192.png", size: 192 },
    { fileName: "maps-pin-512.png", size: 512 },
    { fileName: "maps-pin-maskable-512.png", size: 512, scale: maskableScale },
    { fileName: "maps-pin-apple-touch-icon.png", size: 180 },
  ];

  return icons.map(({ fileName, size, scale }) => ({
    label: fileName,
    document: iconDocument({ artDataUri, background: brandIndigo, scale }),
    outputPath: join(iconDirectory, fileName),
    width: size,
    height: size,
    ratio: 1,
  }));
}

function faviconJobs({ artDataUri, icoDirectory }) {
  const favicons = [
    { outputPath: join(publicDirectory, "favicon-96x96.png"), size: 96 },
    ...icoSizes.map((size) => ({ outputPath: join(icoDirectory, `favicon-${size}.png`), size })),
  ];

  return favicons.map(({ outputPath, size }) => ({
    label: `favicon, ${size} px`,
    document: iconDocument({ artDataUri }),
    outputPath,
    width: size,
    height: size,
    ratio: 1,
  }));
}

const browser = await resolveHeadlessShell();
const devices = JSON.parse(await readFile(join(projectRoot, "app", "shared", "pwa", "appleSplashDevices.json"), "utf8"));
const fontFaces = await fetchLatinFontFaces();

await rm(splashDirectory, { recursive: true, force: true });
await mkdir(splashDirectory, { recursive: true });
await mkdir(iconDirectory, { recursive: true });

process.stdout.write(`Rendering with ${browser}\n\nIcons\n`);
await runInPool(iconJobs(await readSvgDataUri("bin", "assets", "icon.svg")), browser);

const icoDirectory = await mkdtemp(join(tmpdir(), "mypreflight-favicon-"));
await runInPool(faviconJobs({ artDataUri: await readSvgDataUri("public", "favicon.svg"), icoDirectory }), browser);
await writeFaviconIco(icoDirectory);
await rm(icoDirectory, { recursive: true, force: true });

process.stdout.write(`\niOS splash screens (${devices.length} devices)\n`);
const runways = {
  light: await readSvgDataUri("app", "assets", "splash-light.svg"),
  dark: await readSvgDataUri("app", "assets", "splash-dark.svg"),
};
await runInPool(splashJobs({ devices, runways, fontFaces }), browser);

process.stdout.write("\nDone.\n");
