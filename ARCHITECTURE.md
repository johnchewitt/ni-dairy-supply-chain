# ARCHITECTURE.md — NI Dairy Supply Chain Demonstrator

Companion to CLAUDE.md. This is the structural contract; ROADMAP.md says in what order it gets built.

## System overview

A fully client-side SPA. All data is static files served from `/public/data/`; there is no backend in the demonstrator phase. A later phase swaps the data layer for an API without touching the UI (that seam is the point of the design).

```
┌────────────────────────────────────────────────────────────┐
│  UI shell (React 19 + Calcite web components)              │
│  Header · NavRail · FilterPanel · KpiCards · Timeline ·    │
│  InsightsPanel (ECharts)                                   │
├────────────────────────────────────────────────────────────┤
│  State (Zustand stores + memoised selectors)               │
│  dataStore · filterStore · scenarioStore · uiStore         │
├──────────────────────────┬─────────────────────────────────┤
│  Map engine              │  Scenario engine (pure TS)      │
│  @arcgis/map-components  │  outage / flood / TB impact     │
│  + @arcgis/core 5.1      │  functions, fully unit-tested   │
├──────────────────────────┴─────────────────────────────────┤
│  Data layer: fetch + parse + validate /public/data/*.json  │
└────────────────────────────────────────────────────────────┘
```

## Folder structure

```
src/
  app/            App.tsx, routes (if any), providers
  components/
    header/       Header, SyntheticBadge, ViewSwitcher
    nav/          NavRail
    filters/      FilterPanel, filter controls
    kpi/          KpiCards, KpiCard
    timeline/     TimelineBar, TimelineCharts
    info/         About and Data dialogs, milk tables
    calculator/   what a price change means for one herd
    legend/       map key: processors, or TB classes
    insights/     InsightsPanel, charts/
    common/       LoadingState, ErrorState, EmptyState, Panel
  map/            MapContainer, layers/, renderers/, popups/
  state/          dataStore.ts, filterStore.ts, scenarioStore.ts, uiStore.ts, selectors.ts
  scenario/       engine.ts, corridor.ts (flood distances) and their tests
  data/           loadFarms.ts, fetchJson.ts, useDataFile.ts, schema.ts (zod), format.ts, series.ts, tb.ts
  theme/          tokens.css, calcite-overrides.css, echartsTheme.ts
  assets/         consultingwhere-logo.svg (supplied), fonts via @fontsource
public/
  data/           farms.json, processors.json, lgd_simplified.json, assumptions.json,
                  milk_series.json, provenance.json
```

## Data model (see DATA_SOURCES.md for field semantics)

```ts
interface Farm {
  id: string;            // SYNxxxx — synthetic
  lat: number; lon: number;
  lgd: string;           // council district
  dvo: string;           // Divisional Veterinary Office area
  herd: number;          // cows
  litres: number;        // annual
  proc: number;          // index into processors[]
  plant: string;         // assigned collection site name
  km: number | null;     // distance to plant
  tb: number;            // DVO annual herd incidence %
  flood: number;         // 0 = none, else corridor index
}
interface Processor { name: string; colour: string; sites: PlantSite[]; share: number; }
```

`loadFarms.ts` fetches once at boot, validates with zod (schema.ts), and rejects the whole file on any malformed row — surfacing ErrorState with a Retry. Validated, typed, frozen arrays go into `dataStore`. Nothing else in the app touches `fetch`.

## State design

- `dataStore`: farms, processors, status: 'loading' | 'ready' | 'error' (+ error message).
- `filterStore`: processors: Set<number>, lgds: Set<string>, herdBand, dvos; `clearAll()`. Empty sets mean "no filter".
- `scenarioStore`: `{ kind: 'none' | 'outage' | 'flood' | 'tb', plantId?, corridor?, dvo? }`.
- `uiStore`: view ('chain' | 'tb'), open dialog ('about' | 'data' | null), panel open/collapsed flags, isolated processor index | null.
- Supplier view (Stage 2): `filterStore.plant` holds the chosen site (null = all); `selectFilteredFarms` applies it, and `components/suppliers/SupplierList` renders that same result.
- Basemap (Stage 1): `uiStore.basemap` holds the chosen id; one effect assigns it to the existing map. Picker lives in `map/BasemapPicker`.
- `selectors.ts` (the only place deriving data):
  - `selectFilteredFarms` — filters applied.
  - `selectKpis` — farms, cows, litres over filtered set; plus `atRiskLitres`/`%` when a scenario is active.
  - `selectAffected(farm)` — scenario predicate (delegates to scenario engine).
  - `selectChartData` — processor shares, herd histogram (equal 25-cow steps) with median and mean, impact-by-processor.

Rule: map, KPI cards and charts all consume the SAME selectors. If two surfaces could show different numbers for the same concept, the design is wrong.

## Map integration (the part that usually goes wrong — follow exactly)

- `MapContainer` renders `<arcgis-map basemap="...">` once; `useRef` holds the element; an `arcgisViewReadyChange` handler stores the view in a module-level ref and flips `uiStore.mapReady`.
- Farms are a **client-side FeatureLayer** built from the loaded array (`source:` graphics with attributes; `objectIdField: 'oid'`), NOT a GeoJSONLayer-by-URL — this keeps one source of truth (the validated store) and lets filters work offline.
- Renderer: `UniqueValueRenderer` on `proc` with the token palette + `size` visual variable on `litres` (sqrt stops). TB view swaps in a `ClassBreaksRenderer` on `tb` (breaks: 9 / 11 / 13, one blue-cyan ramp). Renderer objects are built in `map/renderers.ts` from theme tokens.
- Changing view assigns a renderer to the same farm layer; no layer or layer view is made again. The TB view also turns grouping off (a ring shows processor mix, which the TB view is not about) and hides the processor sites. Class limits live in `data/tb.ts`, shared by the renderer and the key; a rate on a limit falls in the lower class.
- Filters apply as a `FeatureFilter` on the layer view (fast, no layer rebuild). Isolate (`uiStore.iso`) is a highlight: a `FeatureEffect` dims other processors' farms, and `map/cluster.ts` greys their slices in grouped rings. Scenario highlighting = a `FeatureEffect` (affected: full colour + slight bloom; others: desaturate/dim).
- Grouping: `map/cluster.ts` sets `featureReduction` on the farm layer (pie chart of processors, farm count, summary popup). On by default, toggled by `uiStore.grouped`, and off automatically when zoomed in past 1:300,000. Stage 2 filters and Stage 4 highlighting must be checked with grouping on and off.
- `map/hasWebGL2.ts` is asked before the map is made: without WebGL 2 ArcGIS neither draws nor reports an error, so the app says why instead.
- Plant sites are a small GraphicsLayer with diamond SimpleMarkerSymbols + labels.
- Popups via a `popupTemplate` built in `map/popups/` — formatted numbers, processor name, "(synthetic)" tag.
- React → map: a single `useEffect` per concern subscribing to the store and applying filter/effect/renderer to refs. Map → React: pointer/click events push selection into `uiStore`. No ArcGIS objects in React state, ever.
- Cleanup: on unmount, destroy layers and null the refs (HMR safety in dev).

## Scenario engine (pure, tested)

```ts
affectedByOutage(farms, plant): Farm[]
affectedByFlood(farms, corridor): Farm[]
affectedByTb(farms, dvo): Farm[]
impact(shownFarms, scenario, allLitres): Impact | null
  // farms, count, cows, litres, pctOfShown, pctOfAll, byProcessor[], expectedBreakdowns (TB only)
```

`scenarioStore` holds the choice; `selectImpact` (memoised) passes the filtered farms to `impact()`, and `useImpact`/`currentImpact` hand that one result to the card, banner, panel and popups. `map/useHighlight.ts` glows exactly the farms it returns. `rank()` runs `impact()` over every site, river or vet area for the comparison list. `scenario/corridor.ts` holds the flat frame flood distances are measured in; `map/useFloodBand.ts` buffers the corridor line in that same frame, so the band matches the flags; it imports the buffer operator only when a flood is chosen, which keeps it out of the first map download. No DOM, no ArcGIS imports — importable by tests, map effects and charts alike. This module is the demonstrator's credibility: exhaustively unit-test edge cases (empty selections, Other/direct farms with no plant, combined filter+scenario).

## Charts (ECharts)

- One `useEChart(option)` hook: creates on mount, `setOption` on data change (with `notMerge:false`), resizes via ResizeObserver, disposes on unmount. Dynamic `import('echarts/core')` + needed charts/components only (BarChart, LineChart, GridComponent, TooltipComponent).
- Each chart has a table of the same figures (`ChartTables.tsx`); the share table is the keyboard route to highlighting. The chart chunk loads when the charts are first visible.
- A highlighted processor (`uiStore.iso`) also restyles the processor site graphics (`highlightSites`).
- All options built from `echartsTheme.ts` (tokens). Charts: processor share (horizontal bars, direct value labels), herd-size histogram, scenario impact by processor, timeline series (price p/l and production m litres — two separate single-axis charts stacked, never dual-axis).

## Timeline, About and Data

- Files the map does not need are read by `data/useDataFile.ts` when first shown: fetched once, checked with zod, kept, with its own error and Retry. A fault in one cannot stop the map.
- `TimelineBar` shows the latest month as text. `TimelineCharts` (two line charts on one time line, one scale each) loads only when the chart is on screen; below 900px wide or 760px high the chart starts closed, so phones do not download the charting code on arrival.
- About and Data are one native `<dialog>` (`components/info/InfoDialog.tsx`), loaded on first use. About renders `assumptions.json` whole.
- The price calculator uses the same dialog. Its sums are pure functions in `data/calculator.ts`; what is typed stays in `state/calculatorStore.ts`, in memory only. The starting price is the latest month in `milk_series.json`; the starting yield is the farm data's litres divided by its cows, to the nearest 100.

## Error / loading / empty strategy

- App boot: branded splash (logo + spinner) until fonts + data settle; data error → full-screen ErrorState with cause + Retry.
- Map: skeleton shimmer until `arcgisViewReadyChange`; basemap failure (offline) → ErrorState overlay on the map region, panels still usable.
- Filtered-to-nothing: map shows dimmed basemap, KPI cards show 0 with "no farms match — Clear filters" link; charts show EmptyState, never an empty axis frame.
- Every panel is wrapped in a React ErrorBoundary that renders ErrorState locally — a chart crash must never blank the map.

## Performance

3,048 points is light for the SDK, so grouping is there for legibility, not speed (see Grouping below). Manual chunk for `@arcgis`; lazy-load the insights charts; target: production bundle boots to interactive map < 4s on mid-range laptop, Lighthouse perf ≥ 80 (map apps won't hit 95 — don't chase it).

## Future seams (do not build now)

- `data/` becomes an API client behind the same zod schemas (later phase: real supplier data, per-processor auth tiers).
- `scenario/` grows route-based disruption once road-network routing lands.
- Auth/role: processor sees own detail, aggregate for others — design keeps all per-processor detail access behind selectors so a role check slots in at one layer.
