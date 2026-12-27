<div align="center">

[![mypreflight / maps-app][banner]][homepage]

**MyPreflight Maps.** The ground of any airport, drawn like a printed chart, in the browser.
</div>

## About

**MyPreflight Maps** runs at [maps.mypreflight.io][maps]. It opens on a map of every airport MyPreflight knows. Pick one
and it is drawn with **MyPreflight Map**, the renderer of the [web app][repo-app]: runways, taxiways, aprons, stands,
gates and buildings, in light and dark. There is nothing to sign in to.

- Each airport has its own address, by ICAO or IATA code: [maps.mypreflight.io/EPWA](https://maps.mypreflight.io/EPWA).
- The icon says what an airport is: an international hub, a commercial or local airport, or one mostly for business jets.
  Busier airports have larger icons.
- Runways, terminals, stands and gates can be switched on and off. Gates start switched off.

For flight simulation only.

[![integrity][ci-badge]][ci-url]
[![release][release-badge]][release-url]
[![license][license-badge]][license-url]

A React Router SPA (`ssr: false`) in TypeScript, React, Vite, Tailwind CSS, Flowbite and Leaflet, deployed as static
files. The airports come from the public reads of the [MyPreflight API][repo-api].

## Getting started

You need **Node 26** (see `.nvmrc`).

```shell
git clone git@github.com:mypreflight/maps-app.git
cd maps-app
npm install
npm run dev
```

Open [http://localhost:5180](http://localhost:5180). The API answers browsers only from the addresses it knows, so a local
site needs a local API: start [mypreflight/api][repo-api] with `docker compose up -d --build` and point the site at it.

```shell
echo 'VITE_FLIGHT_TRACKER_API_HOST=http://localhost' > .env.local
```

### Environment

| Variable                       | Required | Description                                                                    |
|--------------------------------|----------|--------------------------------------------------------------------------------|
| `VITE_FLIGHT_TRACKER_API_HOST` | yes      | Base URL of the API. `.env` holds the production one.                          |
| `VITE_APP_URL`                 | no       | The web app, which signs people in. Production when not set.                   |
| `VITE_CARTO_API_KEY`           | no       | Removes the watermark from the CARTO tiles, used when the vector map can't load. |
| `VITE_CLOUDFLARE_ANALYTICS_TOKEN` | no | Counts visits with Cloudflare Web Analytics. Set only for the release. |

### Checks

```shell
npm run lint             # Biome
npm run typecheck        # TypeScript
npm run build            # the site, into build/client
npm run test:storybook   # every story as a test, in headless Chromium
```

## Author

Made by [Oskar Barcz][author] ([@oskarbarcz][author-github]).

## License

[The Unlicense][license-url].

[banner]: .github/image/banner.png
[homepage]: https://mypreflight.io
[maps]: https://maps.mypreflight.io
[author]: https://barcz.me
[author-github]: https://github.com/oskarbarcz
[repo-app]: https://github.com/mypreflight/app
[repo-api]: https://github.com/mypreflight/api
[ci-badge]: https://img.shields.io/github/actions/workflow/status/mypreflight/maps-app/integrity.yaml?label=integrity
[ci-url]: https://github.com/mypreflight/maps-app/actions/workflows/integrity.yaml
[release-badge]: https://img.shields.io/github/v/release/mypreflight/maps-app
[release-url]: https://github.com/mypreflight/maps-app/releases
[license-badge]: https://img.shields.io/github/license/mypreflight/maps-app
[license-url]: UNLICENSE
