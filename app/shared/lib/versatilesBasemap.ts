import { MAX_MERCATOR_LATITUDE } from "~/shared/lib/globeCamera";
import type { GlobeStyle } from "~/shared/lib/globeStyle";

export type BasemapTheme = "light" | "dark";

export type BasemapStyles = Record<BasemapTheme, GlobeStyle>;

const STYLE_FILES: Record<BasemapTheme, string> = {
  light: "map-styles/positrino.json",
  dark: "map-styles/positrino-dark.json",
};

function plainSurface(color: string): GlobeStyle {
  return {
    version: 8,
    sources: {},
    layers: [{ id: "background", type: "background", paint: { "background-color": color } }],
  };
}

export const OFFLINE_BASEMAP_STYLES: BasemapStyles = {
  light: plainSurface("#f2f3f0"),
  dark: plainSurface("#0c0c0c"),
};

let pending: Promise<BasemapStyles | null> | null = null;

async function fetchStyle(theme: BasemapTheme): Promise<GlobeStyle> {
  const response = await fetch(`${import.meta.env.BASE_URL}${STYLE_FILES[theme]}`);

  if (!response.ok) {
    throw new Error(`Basemap style ${STYLE_FILES[theme]} answered ${response.status}`);
  }

  return response.json();
}

async function loadStyles(): Promise<BasemapStyles | null> {
  try {
    const [light, dark] = await Promise.all([fetchStyle("light"), fetchStyle("dark")]);

    return { light, dark };
  } catch (error) {
    console.error("Cannot load the VersaTiles basemap", error);

    return null;
  }
}

export function loadBasemapStyles(): Promise<BasemapStyles | null> {
  pending ??= loadStyles();

  return pending;
}

const MAX_PREFETCHED_TILES = 48;
const VISIBLE_LONGITUDE_DEGREES = 120;
const VISIBLE_LATITUDE_DEGREES = 90;

function vectorTileTemplate(style: GlobeStyle): string | null {
  for (const source of Object.values(style.sources)) {
    if (source.type === "vector" && source.tiles !== undefined && source.tiles.length > 0) {
      return source.tiles[0];
    }
  }

  return null;
}

function tileColumn(longitude: number, tilesAcross: number): number {
  return Math.floor(((longitude + 180) / 360) * tilesAcross);
}

function tileRow(latitude: number, tilesAcross: number): number {
  const clamped = Math.max(-MAX_MERCATOR_LATITUDE, Math.min(MAX_MERCATOR_LATITUDE, latitude));
  const radians = (clamped * Math.PI) / 180;
  const row = Math.floor(((1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2) * tilesAcross);

  return Math.max(0, Math.min(tilesAcross - 1, row));
}

function hemisphereTiles(template: string, longitude: number, latitude: number, tileZoom: number): string[] {
  const tilesAcross = 2 ** tileZoom;
  const columns = new Set<number>();
  for (
    let column = tileColumn(longitude - VISIBLE_LONGITUDE_DEGREES, tilesAcross);
    column <= tileColumn(longitude + VISIBLE_LONGITUDE_DEGREES, tilesAcross);
    column++
  ) {
    columns.add(((column % tilesAcross) + tilesAcross) % tilesAcross);
  }

  const urls: string[] = [];
  for (
    let row = tileRow(latitude + VISIBLE_LATITUDE_DEGREES, tilesAcross);
    row <= tileRow(latitude - VISIBLE_LATITUDE_DEGREES, tilesAcross);
    row++
  ) {
    for (const column of columns) {
      urls.push(template.replace("{z}", String(tileZoom)).replace("{x}", String(column)).replace("{y}", String(row)));
    }
  }

  return urls;
}

export function prefetchBasemapTiles(longitude: number, latitude: number, zoom: number) {
  void loadBasemapStyles().then((styles) => {
    const template = styles === null ? null : vectorTileTemplate(styles.light);
    if (template === null) return;

    const urls = hemisphereTiles(template, longitude, latitude, Math.max(0, Math.floor(zoom)));
    if (urls.length > MAX_PREFETCHED_TILES) return;

    for (const url of urls) {
      void fetch(url)
        .then((response) => response.arrayBuffer())
        .catch(() => null);
    }
  });
}
