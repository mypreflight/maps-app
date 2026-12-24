# AGENTS.md

This file provides guidance to coding agents working with code in this repository.

## MyPreflight knowledge base

This repo is part of MyPreflight. The knowledge base lives in [mypreflight/product](https://github.com/mypreflight/product). It is the primary source of truth for product decisions, data sources and design rules. Read it by URL before working here:

- Start: https://raw.githubusercontent.com/mypreflight/product/main/CLAUDE.md
- The map: https://raw.githubusercontent.com/mypreflight/product/main/product/mypreflight-map.md
- Design rules: https://raw.githubusercontent.com/mypreflight/product/main/product/brand/design-rules.md

If this file or the code contradicts the knowledge base, the knowledge base takes precedence. Flag the conflict; don't silently change either side. When your change alters product behaviour, also open a PR to the knowledge base. When it ships something people will notice, also open one to [mypreflight/landing](https://github.com/mypreflight/landing) with a changelog entry.

## What this is

MyPreflight Maps, at https://maps.mypreflight.io: one full-screen map of airports, and MyPreflight Map for the one that is open. It has one route, `/:icaoCode?`, and `/embed` for a frame on another page, no sign-in, and writes nothing. It is meant to be found: see Pages for search engines and link previews.

- **Stack:** the web app's ([mypreflight/app](https://github.com/mypreflight/app)): React Router v8 with SSR off, React 19, Vite 8, TypeScript 7, Tailwind CSS v4, Flowbite React, Leaflet over a MapLibre basemap, Biome, Storybook. Follow that repo's `AGENTS.md` for code style, feature slices and design tokens.
- **Commands:** `npm run dev` (port 5180), `lint`, `lint:fix`, `typecheck`, `build`, `storybook`, `test:storybook`. CI runs lint, typecheck, both builds and the story tests. There are no unit tests: a new component or rule ships with a story that checks it.
- **Versions:** title every PR as a Conventional Commit and never edit `version` in `package.json`. The `version` check sets it.
- **Deploy:** merging to `main` tags the version and deploys to GitHub Pages. `release.yaml` also builds and deploys every night without a new version, so airports added since the last release get their pages. GitHub stops the nightly run after 60 days without a commit; it is switched on again under Actions.
- **Visits** are counted with Cloudflare Web Analytics (`VisitorCounter`): pages, referrers and countries, without cookies, so there is no consent banner. The script follows the address by itself, airports opened by zooming included. The token comes from the repository variable `VITE_CLOUDFLARE_ANALYTICS_TOKEN` in the release build only, so local runs and CI count nothing. Anything that adds cookies, stores something in the browser or identifies a visitor needs consent first, and a change to the privacy policy in `mypreflight/landing`.
- **Icons, favicons and splash** are Maps' own, so it can't be mistaken for the main app on a home screen or in a tab: a white map pin on indigo with the mark inside (the main app has the indigo mark on `gray-50`). The splash is the end of runway 33 at Warsaw Chopin, drawn from its real outline, aprons, taxiways and runways in the map's colours. The artwork is four files: `bin/assets/icon.svg`, `public/favicon.svg` (the same pin, larger and without the shadow, for 16 px) and `app/assets/splash-light.svg` and `splash-dark.svg`, square with the runway end in the middle so any screen can crop them. Their number is drawn as shapes, because a picture can't use a web font. `npm run generate:pwa-assets` draws `public/icons/`, `favicon-96x96.png`, `favicon.ico` and the 88 iOS startup images in `public/splash/` from them; never edit those by hand. The startup images copy `app/routes/common/Splash.tsx`, so a launch shows no jump: change the two together and run the generator again. Give an icon a new file name when it changes, since installed copies refresh by address. The home-screen label is "Maps", because phones cut "MyPreflight Maps" down to "MyPreflight". `public/screenshots/` are captures of the live site for Chrome's install dialog, 1440x900 and 390x844 at scale 2.

## The renderer is a copy

The code that draws an airport comes from `mypreflight/app` and keeps the same paths, so the two can be compared file by file:

- `app/features/airport-map/`, `app/features/ground-detail/model/`
- `app/features/flight/components/Map/Element/` and `app/features/flight/hooks/`
- `app/features/{runway,terminal,gate,parking-position,city,country}/`, `app/features/airport/components/Briefing/StandPopupCard.tsx`
- `app/shared/lib/`, `app/styles/airport-map.css`, `app/styles/utilities.css`, `public/map-styles/`

It was copied from app 2.182.0. **Change how the map looks in the app first, then copy the files here**; a fix made only here is lost at the next copy. Differences on purpose: `MapTileLayer.tsx`, `MapAttribution.tsx`, `utilities.css` and `groundDetail.model.ts` are trimmed, `ground-detail/service.ts` holds only the public read, and each slice's `index.ts` exports the model only, so no form or Operations code comes along.

What is this repo's own: `app/features/airport/` (the page, panel, markers, camera and search), `app/routes/`, `app/root.tsx`, `app/shared/api/fetchPublic.ts` and `app/styles/airport-markers.css`.

## Pages for search engines and link previews

The map needs a browser, but a search engine or a chat app reads only the HTML it is sent. So the build writes a real page for `/` and for every airport, by ICAO and by IATA code (`react-router.config.ts`, `prerender`).

- **What a page holds:** `BuiltPage`, the panel without the map, with the airport's name, codes, runways and counts, or every airport as a link on `/`. The browser shows it until the map runs. Everything that touches `window` or Leaflet stays out of it: the map page is `AirportMapPage.client.tsx`, and what needs a browser waits for `useIsRunning`.
- **The data is read once, during the build,** from the production API (`airportPage.server.ts`). `clientLoader` returns null, so moving between airports asks for no built data. A build that can't read the airports fails, because deploying it would take every airport's page off the site.
- **The head** comes from `airportHead.mapper.ts`: title, description, canonical address, Open Graph and X tags, and schema.org data. The canonical is always the ICAO address, so the IATA page counts as the same one. `usePageTitle` writes the title once the map runs, with the same words.
- **`bin/finish_pages.mjs` runs after the build.** It turns `EPWA/index.html` into `EPWA.html`, because GitHub Pages redirects `/EPWA` to `/EPWA/` for a folder. It copies each page to its lower case address too, `epwa.html`, because GitHub Pages tells the two apart and `/epwa` would answer 404 to search engines and link previews; the copy names `/EPWA` as its address. It writes `sitemap.xml` from the canonical addresses, and copies React Router's fallback page to `404.html`, which opens the site on any other address, such as `/epwa` or an airport added today. The service worker serves the same fallback page.
- **Preview pictures:** every airport has its own, `social/EPWA.jpg`, 1200 × 630: its name and codes beside its real map. `bin/generate_social_cards.mjs` photographs the built site in headless Chromium after the build, in the release only. `social/cards.json` on the live site keeps a fingerprint of what each picture shows, with the airport's `lastDataUpdate`, so a release draws only new and changed airports and takes the rest from the live site. **Raise `design` in that script when the renderer or the picture changes how airports look**, or the old pictures stay. An airport that can't be drawn gets the site's picture and is tried again in the next build. The site's own picture is `public/social/maps.jpg`; `npm run generate:social-cards -- --site` draws it again after a build, and codes instead of `--site` draw only those airports.
- **To check a change here, read the built HTML**, not the running site: `npm run build`, then look in `build/client/EPWA.html`. Lint, types and stories don't cover it.

## How it works

- **Data:** `GET airport/marker` once for every airport, then for the open one `airport/:id`, `runway`, `terminal`, `parking-position`, `gate` and `ground-map`. All of them are public. The API admits this site by origin (`src/core/http/cors/cors.config.ts` in `mypreflight/api`): production, and `http://localhost:5180` for a local API. A new read must be open without sign-in there.
- **Flagship airports come first**, in the list and as filled dots on the map, and they keep their code where two have no room. That is `dataQuality` on the marker, the grade Operations give an airport by hand. It says nothing about what the map holds, so the notice on an open airport without taxiways goes by its ground map instead.
- **Labels and drawing follow the zoom.** Every airport has its own dot, never grouped. Codes appear from zoom 6 (`AirportMarkers`), names from 9, and the drawing takes over from the label where the renderer's own stages say (`AirportZoomStages`). The label is the renderer's `chart-far-label` with a glow added in `airport-markers.css`, because the site shows it over a busier map. With no airport drawn, `AirportZoomStages` still runs, with empty bounds, so the names fade in the same way.
- **`/embed` is the map for a frame on another page** (`app/features/embed/`), today the Maps section of mypreflight.io: one airport, the zoom buttons and the credits, without the panel, the theme button or a link that would open the app inside the frame. `/embed?airport=EPWA&at=52.171,20.967&zoom=17&theme=dark` opens on that view; without `at` and `zoom` it fits the whole airport.
  - It tells the page around it `{ mypreflightMaps: "ready" }` once the airport is drawn, `"failed"` when it can't be, and `"left"` on Escape. The page around it changes the theme with `{ theme: "light" | "dark" | "auto" }`. mypreflight.io depends on these, so change them in both repos.
  - **It stores nothing.** A browser counts mypreflight.io and maps.mypreflight.io as one site, so a frame there shares this site's storage. `useEmbedTheme` therefore never uses Flowbite's `setMode`, which would overwrite the theme a visitor chose here, and `root.tsx` leaves out the theme script, `sw-recovery.js`, the service worker and the visit counter.
  - It is built as one page, `noindex` and outside the sitemap. The service worker lets `/embed` through to the network, so a visitor with an older build never gets that build in the frame.
- **The map opens airports by itself.** From zoom 10 `MapCamera` opens the airport nearest the middle, within 12 NM, and closes it below 9.7 or once the map has moved on. It replaces the address instead of adding to the browser's history, and the view stays where it is. One airport is open and drawn at a time, because the zoom stages belong to the whole map.
- **The list follows the map.** Without a search it holds the airports in view, in the part the panel leaves free (`MapCamera`). A search covers every airport.
- **The camera** moves once per airport someone picks: `useAirportDrawing` gives the airport's place first, so the map goes there while the ground is still loading, and nothing is drawn until all of it is ready. Closing the airport brings back the view it was opened from. `useAirportDrawing` keeps every drawn airport until the page is closed.
- **Markers are not in the tab order**, because the panel lists the same airports as links.
- An address with an IATA code or small letters is rewritten to the ICAO code. An unknown code goes to `/` with the code left in the search.
