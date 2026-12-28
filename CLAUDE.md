# CLAUDE.md — NI Dairy Supply Chain Demonstrator

Instructions for Claude Code working in this repository. Read ARCHITECTURE.md, DATA_SOURCES.md and ROADMAP.md before writing code. Build strictly one roadmap stage at a time; never jump ahead.

## What this is

An interactive demonstrator of the Northern Ireland dairy supply chain and its risks, built by ConsultingWhere. It shows 3,048 **synthetic** farms, the processor each supplies, and what a plant outage, flood or TB restriction puts at risk. Every screen must carry a visible "SYNTHETIC DATA" badge — this is non-negotiable and must never be removed, hidden behind a toggle, or styled into invisibility. The mocked-data caveat under the header must stay visible too.

## Stack (verified December 2026 — do not substitute)

| Package | Version | Notes |
|---|---|---|
| react / react-dom | ^19 | React 19 custom-element support is required |
| typescript | ^5 | `strict: true`, no `any` |
| vite | ^7 | plain `@vitejs/plugin-react` |
| @arcgis/core | ~5.1 | SDK 5.x uses semantic versioning; 5.0 had breaking changes (incl. TypeScript import changes), 5.1 does not. Never mix 4.x docs/snippets into this codebase |
| @arcgis/map-components | ~5.1 | web components (`<arcgis-map>`); import per component: `import "@arcgis/map-components/components/arcgis-map"` |
| @esri/calcite-components | ~5.1 | MUST match the SDK minor (SDK 5.1 ↔ Calcite 5.1, they are peerDependencies). Do NOT use @esri/calcite-components-react — deprecated since 5.0; use the web components directly in JSX |
| echarts | ^6 (fall back to ^5.6 if ^6 unavailable) | import from `echarts/core` with tree-shaking; write our own thin React hook wrapper, no `echarts-for-react` |
| zustand | ^5 | all shared state |

After the first `npm install`, record the exact resolved versions in a table at the bottom of this file and pin them in package.json. If `npm ls` shows a peerDependency warning between @arcgis/* and @esri/calcite-components, stop and fix versions before writing any code.

## Commands

```
npm run dev          # Vite dev server
npm run build        # tsc -b && vite build — MUST pass at the end of every stage
npm run preview      # serve the production build
npm run typecheck    # tsc --noEmit
npm run lint         # eslint .
npm run test         # vitest run
npm run test:e2e     # playwright test (from Stage 1 on)
```

## Hard rules

1. **The production build is the definition of done.** No stage is complete until `npm run build` and `npm run typecheck` pass clean and the preview renders with zero console errors.
2. **The map must actually load.** "Compiles" is not "works". After any change touching the map, verify in the browser: the selected basemap's tiles visible (dark grey by default), farm layer drawn, no red console output. The Playwright smoke test (`map renders ≥1 farm graphic, no console errors`) guards this from Stage 1.
3. **One MapView, created once.** The `<arcgis-map>` element is mounted once in `MapContainer` and never re-created on React re-render. React state flows INTO the map via refs/props and `reactiveUtils`; map events flow OUT via the component's `arcgisViewReadyChange` / view events into the Zustand store. Never store ArcGIS view/layer objects in React state — keep them in refs or a module-level registry.
   - Object or array props on `<arcgis-map>` must be constants defined outside the component. A literal in JSX is reapplied on every render and throws away where the user had moved the map.
   - `MapContainer` is loaded with `React.lazy`. Nothing outside `src/map/` may import from `@arcgis`, or the mapping library returns to the first download.
   - Basemaps are applied only through `map/loadBasemap.ts`, which fetches one tile first. The element gets no `basemap` attribute, so farms still draw when a basemap cannot load.
4. **State lives in Zustand stores** (`src/state/`). Components select narrowly. No prop-drilling of filter state, no duplicated derived data — KPIs, filtered farms and scenario impacts are memoised selectors used by map, KPI cards and charts alike, so the three can never disagree.
5. **All colours come from tokens** in `src/theme/tokens.css`. No hex literals in components. Calcite is themed by overriding its CSS custom properties from our tokens under `.app-dark`.
6. **Loading / error / empty states are first-class.** Every async surface (map init, data fetch, chart data) renders one of: skeleton/spinner with label; an error card with the cause and a Retry action; an empty state that says why it's empty and how to change that (e.g. "No farms match these filters — clear filters"). Never a blank panel, never an uncaught promise.
7. **Synthetic data stays synthetic.** Never commit, fetch or hard-code real farm or supplier records. Dataset schema changes go through DATA_SOURCES.md first.
8. **No new dependencies** without a one-line justification added to this file.
9. Keep components under ~150 lines; feature folders per ARCHITECTURE.md; named exports only.

## Design language — "dark emerald / midnight navy / cyan"

Tokens (authoritative copy in `src/theme/tokens.css`):

```css
--bg-app:       #081120;  /* midnight navy, app background          */
--bg-surface:   #0d1b32;  /* panels, header                         */
--bg-raised:    #13244a;  /* cards, popovers                        */
--hairline:     rgba(103, 232, 249, 0.14);
--emerald-600:  #059669;  /* primary actions                        */
--emerald-400:  #34d399;  /* accents, positive deltas               */
--emerald-deep: #064e3b;  /* fills, selected states                 */
--cyan-400:     #22d3ee;  /* interactive highlights, focus rings    */
--cyan-200:     #a5f3fc;  /* data emphasis on dark                  */
--text-1:       #e8f3f5;
--text-2:       #93a8bd;
--risk:         #fb7185;  /* scenario-affected                      */
--warn:         #fbbf24;  /* SYNTHETIC badge, cautions              */
```

- Type: display **Sora** (600/700) for the wordmark, KPI numbers and panel titles; UI/body **Manrope**; **IBM Plex Mono** for figures in tables and axis ticks (`font-variant-numeric: tabular-nums`). Self-host via @fontsource.
- Basemaps (added 26 December 2026), chosen from a picker on the map: Dark grey `dark-gray-vector` (default), OpenStreetMap `osm`, Imagery `satellite`, Imagery with labels `hybrid`, Light grey `gray-vector`. These ids are built into @arcgis/core 5.1.27 and their definitions carry no API key. Do not use `arcgis/*` style ids without a key. Esri's terms expect an ArcGIS account for its services; OpenStreetMap's public tiles are for light use only. Keep attribution visible.
- Farms are grouped by default (added 26 December 2026): rings show the processor mix, with a farm count and a summary popup that says "synthetic". The "Group farms" tick box turns grouping off; it also stops past 1:300,000.
- Farm points, plant sites and district outlines need a contrasting halo so they stay legible on light and imagery basemaps.
- The map is the hero — panels float over it with translucent navy (`backdrop-filter: blur`), hairline borders, 10px radius, soft shadows. No heavy chrome.
- Categorical processor palette on navy (keep this order; it is also the legend order): emerald `#34d399`, cyan `#22d3ee`, violet `#a78bfa`, amber `#fbbf24`, rose `#fb7185`, blue `#60a5fa`, slate `#94a3b8` (= Other). Identity is never colour-alone: legend chips carry names, popups name the processor, and the legend click-to-isolate interaction exists from Stage 3.
- ECharts: one shared theme object built from the tokens; thin marks, recessive gridlines (`--hairline`), direct labels over legends where ≤4 series; no dual axes, ever.
- Motion: 150–200ms ease-out; respect `prefers-reduced-motion`.
- The ConsultingWhere logo appears in the header/home view from `src/assets/consultingwhere-logo.svg`. The file is supplied separately; until it exists, render a text wordmark fallback ("ConsultingWhere") — do NOT invent or draw a logo.

## Layout contract (see ARCHITECTURE.md for the component tree)

Full-viewport app, map always the primary focus:

- **Header** (56px): logo, product name, SYNTHETIC DATA badge, view switcher (Supply chain / TB risk), overflow actions.
- **Left nav rail** (calcite-action-bar, 48px): Map (closes side panels), Filters, Insights, Timeline, Scenarios, Data, About.
- **Filter panel** (own `Panel` component, left, collapsible, 300px at 1200px and wider, 240px from 900–1199px): processor, council district, herd-size band, DVO; Clear all.
- **Map** (centre, full bleed): `<arcgis-map>`; attribution bottom-right; legend bottom-left.
- **KPI cards** (floating over map, top): farms · cows · litres · % at risk (scenario-aware).
- **Timeline bar** (bottom, collapsible): the latest DAERA milk price and volume as text, with two monthly charts under it (about 170px in all). Below 900px wide or 760px high the charts start closed. A link beside the figures opens the price calculator (added 28 December 2026).
- **Insights panel** (own `Panel` component, right, collapsible, 340px at 1200px and wider, 260px from 900–1199px): charts + scenario impact.
- Responsive: below 900px the side panels become full-height overlays toggled from the rail; KPI cards collapse to a horizontal scroll strip; map keeps ≥55vh. The product name stays in the header; the view switcher moves into the overflow menu. Narrowing the screen closes both overlays; widening restores the panels.

## Testing

- **Vitest** for pure logic: scenario engine, selectors, formatters (`src/**/*.test.ts`). The scenario engine is pure TS and must reach ~100% branch coverage — it is the demonstrator's credibility.
- **Playwright** smoke pack, run at every stage gate: app boots with no console errors; map container reaches `arcgisViewReadyChange`; ≥1 farm rendered; each stage adds its own assertions (ROADMAP.md lists them).
- Formatters: UK locale (`en-GB`), litres as `2.80bn` / `12.4m`, no raw floats in the UI.

## Known traps (read before Stage 0)

- Calcite + Vite HMR can duplicate web components in dev; if seen, verify against `npm run preview` before "fixing" production code.
- Don't import whole `@arcgis/core` barrels; import concrete modules (`@arcgis/core/layers/FeatureLayer.js`).
- Vite will warn about large chunks — split `@arcgis` into a manual chunk; don't chase warnings below 1 MB further.
- Calcite assets: with npm + map-components the styles load automatically; if icons 404, set `setAssetPath` per Calcite docs rather than copying assets ad hoc.
- JSX custom elements use lower-case attribute names and events like `onarcgisViewReadyChange`; TypeScript needs the packages' JSX type references (`/// <reference types="@esri/calcite-components/types/react" />`).


## Resolved versions (Stage 0, 26 December 2026)

Pinned exactly in package.json and package-lock.json. ArcGIS and Calcite stay on 5.1.x (5.2 is published).
No peerDependency warnings from `npm ls`. npm 10 crashes adding dev dependencies here (`edgesOut`); use `npx npm@11 install`.

| Package | Version |
|---|---|
| @arcgis/core | 5.1.27 |
| @arcgis/map-components | 5.1.27 |
| @esri/calcite-components | 5.1.2 |
| @fontsource/ibm-plex-mono | 6.0.0 |
| @fontsource/manrope | 6.0.0 |
| @fontsource/sora | 6.0.0 |
| echarts | 6.1.0 |
| react | 19.3.1 |
| react-dom | 19.3.1 |
| zod | 4.6.7 |
| zustand | 5.1.1 |
| @eslint/js | 9.39.5 |
| @playwright/test | 1.66.1 |
| @types/node | 22.20.8 |
| @types/react | 19.3.4 |
| @types/react-dom | 19.3.0 |
| @vitejs/plugin-react | 5.2.0 |
| eslint | 9.39.5 |
| eslint-plugin-react-hooks | 7.1.1 |
| globals | 17.15.1 |
| typescript | 5.9.3 |
| typescript-eslint | 8.77.0 |
| vite | 7.3.8 |
| vitest | 4.1.12 |

Dev dependencies beyond the stack table: eslint set (linting), globals (lint environment), @types/* (typings).

Python packages used only by the scripts in `scripts/`, never by the app: numpy and shapely (geometry), basemap-data-hires (coastline and lake outlines), openpyxl (reading DAERA's milk spreadsheet).
