# NI Dairy Supply Chain Demonstrator

**Farm data is mocked up for this demonstrator.** Farms, herd sizes, milk volumes and the links between farms and processors are invented, scaled to census totals and to estimates of processor shares. TB rates are published averages for each vet area, not farm results. Processor names are real companies, but nothing here shows a real supply relationship.

Live site: https://johnchewitt.github.io/ni-dairy-supply-chain/

The demonstrator has the map, filters, headline figures, farm list, charts, what-if scenarios (a site closed, a flood, a TB area) with every choice of each kind ranked, a TB risk view, DAERA's monthly milk price and volume since 2000, a calculator for what a price change means for one herd, and About and Data pages. Choose a processor in the map key, or its bar in the charts, to highlight it. The **Sources** button under the header says which figures are published and which are invented.

Nearby farms are grouped into rings that show how many there are and which processors they supply. Untick "Group farms" or zoom in to see individual farms.

## Quickstart

You need Node 22, an internet connection, and a browser with WebGL 2.

    npm ci
    npm run build
    npm run preview

Open the address that the last command prints (normally http://localhost:4173).

To work on the code, use `npm run dev`. If npm stops with an `edgesOut` error while adding a package, use `npx npm@11 install`.

## Publishing

`npm run build` writes a static site to `dist/`, which any web server can host. There is no back end. A push to `main` on GitHub builds it and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

## Checks

    npm run typecheck
    npm run lint
    npm test

Browser tests run against the built app. Install the two browser engines once, then run them:

    npx playwright install chromium webkit
    npm run build
    npm run test:e2e

Add `-- --project=chromium` to use one engine. The **Browser tests** workflow on GitHub runs both, for pull requests and for pushes to any branch except `main`.

## Demonstrator limits

The data and the model:

- Farms, herd sizes, milk volumes and supply links are synthetic. Processor shares are estimates, not figures from the processors.
- Collection sites are placed from public addresses and should be confirmed before any commercial use (see `DATA_SOURCES.md`). The two cross-border points are not real sites.
- "Site closed" assumes no rerouting and no spare capacity elsewhere.
- "Flood" takes farms within 6 km of a rough line along a river. It is not a flood map and says nothing about road closures.
- "TB area" puts each farm with the nearest of ten approximate office points, not a mapped boundary, and uses the area's average rate.
- The milk price and volume are a copy of DAERA's release of 3 December 2026 and do not update by themselves.
- The calculator shows milk income, not profit, and is not a forecast.

The app:

- It needs the internet. The map library fetches some of its files from Esri, and the basemaps come from Esri and OpenStreetMap.
- The first visit downloads about 3 MB and is slow to become responsive on weak hardware. Lighthouse 13 on a test machine with two processors and no graphics card scored performance 49 (desktop) and 50 (mobile), below the target of 80; accessibility and best practices scored 100. It has not been measured on an ordinary laptop or phone.
- The browser tests have run in Chromium only. The WebKit engine was spot-checked with WebKitGTK on Linux, which is not Safari. Firefox, a real phone and a screen reader have not been tried.
- Single farms cannot be picked on the map with the keyboard; use the farm list. The map's own zoom buttons and popups still animate when reduced motion is asked for.
- Layouts are designed for screens 390 pixels wide and up. Narrower screens work but are crowded. On a 4K screen with no display scaling the text is small; zoom the browser.
- Collection site markers can cover affected farms.
- The ConsultingWhere logo has not been supplied, so the name shows as text.

## Data and attribution

- Farms: synthetic. Method and assumptions are in `DATA_SOURCES.md`.
- Council boundaries: contains public sector information licensed under OSNI Open Data.
- Calibration figures: published DAERA statistics (June 2026 census, 2025 milk output, TB to October 2026). Processor shares are Irish Farmers Journal estimates (December 2026) and, for the smaller processors, our judgement.
- Milk price and production by month: DAERA National Statistics, released 3 December 2026, © Crown copyright.
- Coastline and large loughs, used to keep farms on land: GSHHG (Wessel and Smith), LGPL.
- Basemaps: Esri and OpenStreetMap contributors, credited on the map. Esri requires an ArcGIS account for published apps that use its services.

Logo: add `src/assets/consultingwhere-logo.svg`; it replaces the text wordmark on the next build.
