# NI Dairy Supply Chain Demonstrator

**Farm data is mocked up for this demonstrator.** Farms, herd sizes, milk volumes, TB rates and the links between farms and processors are invented or estimated. Processor names are real companies, but nothing here shows a real supply relationship.

Live site: https://johnchewitt.github.io/ni-dairy-supply-chain/

This is Stage 1 of 7 (map and data). See `ROADMAP.md` for what comes next.

Nearby farms are grouped into rings that show how many there are and which processors they supply. Untick "Group farms" or zoom in to see individual farms. The map needs a browser with WebGL 2.

## Run it

Needs Node 22.

    npx npm@11 ci
    npm run dev        # open the address it prints

## Checks

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
Browser tests: run `npx playwright install chromium` once, then `npm run build && npm run test:e2e`.

A push to `main` builds the app and publishes it to GitHub Pages.

## Data and attribution

- Farms: synthetic. Method and assumptions are in `DATA_SOURCES.md`.
- Council boundaries: contains public sector information licensed under OSNI Open Data.
- Calibration figures: published DAERA statistics.
- Coastline and large loughs, used to keep farms on land: GSHHG (Wessel and Smith), LGPL.
- Basemaps: Esri and OpenStreetMap contributors, credited on the map. Esri requires an ArcGIS account for published apps that use its services.

Logo: add `src/assets/consultingwhere-logo.svg`; it replaces the text wordmark on the next build.
