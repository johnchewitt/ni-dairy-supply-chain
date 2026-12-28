# NI Dairy Supply Chain Demonstrator

**Farm data is mocked up for this demonstrator.** Farms, herd sizes, milk volumes and the links between farms and processors are invented, scaled to census totals and to estimates of processor shares. TB rates are published averages for each vet area, not farm results. Processor names are real companies, but nothing here shows a real supply relationship.

Live site: https://johnchewitt.github.io/ni-dairy-supply-chain/

This is Stages 0 to 5 of 7: the map, filters, headline figures, supplier list, charts, what-if scenarios (a site closed, a flood, a TB area) with every choice of each kind ranked, a TB risk view, DAERA's monthly milk price and volume since 2000, a calculator for what a price change means for one herd, and About and Data pages. Hardening is still to come (see ROADMAP.md). Choose a processor in the map key, or its bar in the charts, to highlight it. The **Sources** button under the header says which figures are published and which are invented.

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
- Calibration figures: published DAERA statistics (June 2026 census, 2025 milk output, TB to October 2026). Processor shares are Irish Farmers Journal estimates (December 2026) and, for the smaller processors, our judgement.
- Milk price and production by month: DAERA National Statistics, released 3 December 2026, © Crown copyright.
- Coastline and large loughs, used to keep farms on land: GSHHG (Wessel and Smith), LGPL.
- Basemaps: Esri and OpenStreetMap contributors, credited on the map. Esri requires an ArcGIS account for published apps that use its services.

Logo: add `src/assets/consultingwhere-logo.svg`; it replaces the text wordmark on the next build.
