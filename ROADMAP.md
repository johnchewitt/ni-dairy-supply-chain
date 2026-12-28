# ROADMAP.md — NI Dairy Supply Chain Demonstrator

Seven stages. Each stage ends at a **gate**: `npm run typecheck`, `npm run build`, `npm run test` (and from Stage 1, `npm run test:e2e`) all pass, the preview runs with zero console errors, and the stage's checklist below is demonstrably true in the browser. Do not start stage N+1 with stage N's gate open. PROMPTS.md carries the build and verification prompts for each stage.

## Stage 0 — Foundation (shell, theme, no map yet)

Scaffold Vite + React 19 + TS strict; install and PIN @arcgis/core ~5.1, @arcgis/map-components ~5.1, @esri/calcite-components ~5.1 (verify no peer warnings), zustand, zod, echarts, @fontsource (Sora, Manrope, IBM Plex Mono); eslint + vitest + playwright configured. Theme tokens + Calcite dark overrides. Full layout shell with placeholder content: header (logo fallback, SYNTHETIC badge, view switcher disabled), nav rail, collapsible filter panel (empty), map region placeholder, floating KPI cards (skeletons), timeline bar placeholder, insights panel (empty state). Branded loading splash; root ErrorBoundary.

**Gate adds:** layout matches the contract at 1440px, 1024px and 390px; panels collapse/expand; recorded dependency versions appended to CLAUDE.md.

## Stage 1 — Map core + data layer

`loadFarms.ts` with zod validation; dataStore with loading/error/ready; `<arcgis-map>` with dark basemap; farms FeatureLayer (UniqueValueRenderer by processor, size by litres); plant sites layer; popups with formatted values + "(synthetic)"; LGD outlines; map skeleton + error overlay states. Playwright smoke: boots clean, `arcgisViewReadyChange` fires, farms render.

**Gate adds:** map visibly loads with ~3,050 points coloured by processor; kill the network in devtools and reload → data ErrorState with Retry, no blank screen; calibration unit test (totals per DATA_SOURCES.md) passes.

**Basemap picker (added 26 December 2026):** Dark grey (default), OpenStreetMap, Imagery, Imagery with labels and Light grey (ids in CLAUDE.md). A keyboard-accessible control on the map, usable at 390px. Switching changes `map.basemap` only: same MapView, same layers, filters and extent. A basemap that fails to load shows a message and offers to return to the previous one.

**Stage 1 status (26 December 2026):** built, reviewed, and the six review faults fixed: map position reset, controls covering the phone popup, silent tile failures, margins not following resize, colliding site names, raw error text. Also fixed on retest: the side panels covered the top edge of the map credits. Site names appear from about 1:2,500,000 and need Esri's font server. Not yet verified: a real phone, Safari, a screen reader, `npm run test:e2e` with Playwright's own browser download, and a basemap that fails part-way through use (only the moment of choosing it is checked).

**Grouping (added 26 December 2026):** farms are grouped at the start, each group a ring showing its processor mix and farm count; clicking one summarises it. A "Group farms" tick box turns it off, and zooming in past 1:300,000 ungroups. A browser without WebGL 2 is told why there is no map. Not yet verified on a real phone or graphics card.

**Gate adds (basemaps):** each of the five renders with correct attribution; switching keeps the view and layers; points and labels are legible on all five.

## Stage 2 — KPIs + filters, wired state

filterStore + selectors; FilterPanel live (processor, LGD, herd band, DVO; Clear all); KPI cards computed from `selectKpis`; FeatureFilter applied on the layer view; legend (bottom-left) with counts; filtered-to-zero empty states everywhere.

**Gate adds:** pick any filter combo — map, KPI cards and legend counts agree exactly; zero-match state shows the Clear-filters path; e2e asserts KPI text changes when a filter is applied.

**Supplier view (added 26 December 2026):** select a processor or one of its plant sites (in the filter panel or by clicking the site on the map) to see the farms assigned to it, on the map and in a searchable, sortable list (farm id, district, herd, litres, distance to site) with totals. Choosing a row zooms to that farm. The list is labelled synthetic; assignments are modelled, not real supply relationships. Other/direct farms have no site or distance.

**Gate adds (supplier view):** list, map, KPI cards and legend agree for a chosen processor and a chosen site; clearing restores all farms; the list works at 390px.

**Stage 2 status (27 December 2026):** built. The supplier list sits in the Insights panel; a bar under the figures says what the filters leave and offers "View list" and "Clear filters". The legend starts open from 1200px wide and folded below that. "At risk" shows a dash until Stage 4. Not yet verified: a real phone, Safari, a screen reader.

**Review of Stages 0 to 2 (27 December 2026).** Five improvements:

1. TB rates are labelled "published figure" or "our estimate" in the farm popup, with the period corrected.
2. A Sources note states what is invented, the totals and their vintage, and the boundary licence statement.
3. A button returns to all of Northern Ireland, and the chosen collection site is ringed.
4. Accessibility and small screens: figures strip reachable by keyboard, error message no longer hidden behind the figures, legend and basemap bar no longer overlap at 320px or cover a popup, shorter figures on a phone held sideways.
5. The mapping library loads after the page: first script down from 820 kB to 180 kB compressed. Total download to show the map is about the same.

Still not verified: a real phone or tablet, Safari, Firefox, a screen reader, a Lighthouse score, `npm run test:e2e` with Playwright's own browser download, and a basemap that fails part-way through use. Carry forward: confirm the farm count and district split against the 2026 census data tables, and add the ConsultingWhere logo when supplied.

**Data update before Stage 3 (27 December 2026).** Recalibrated to the June 2026 census (331,835 dairy cows) and DAERA TB rates to October 2026, now published for all ten vet areas. Six plant positions corrected by 1.6 to 6.2 km from public address listings (see DATA_SOURCES.md); positions are still approximate. The generator now lives in `scripts/`.

## Stage 3 — Insights panel + charts

ECharts theme from tokens; `useEChart` hook; processor share bars + herd histogram in InsightsPanel, driven by the same selectors; legend click-to-isolate (store `iso`), reflected on map + charts; chart loading/empty states; panel ErrorBoundaries.

**Gate adds:** isolate a processor → map dims others AND charts re-rank, from one store value; charts resize cleanly with panel collapse and window resize.

**Stage 3 status (28 December 2026):** built. The Insights panel has two views, Charts and Farm list; choosing a collection site or "View list" opens the list. Share bars are by litres of the farms the filters leave, and re-rank with the filters. A name in the map key or a share bar highlights one processor: single farms are dimmed with a FeatureEffect, and the slices of grouped rings are greyed (effects do not dim parts of a group). Highlighting leaves the headline figures, counts and list unchanged; the herd chart shows the highlighted processor's farms. Charts load after the page (about 170 kB compressed).

**Stage 3 review (28 December 2026).** Gate passed: each of the seven processors changes the map, share bars and histogram together and a second choice restores; charts resize without piling up; a failed chart download leaves the map and farm list working. Chart figures were recalculated separately from `farms.json` and matched; every farm has the nearest site of its processor, the right distance and its area's TB rate; 3,048 of 3,050 farms fall inside their district on the full outline (the other two are 1 m and 29 m outside). Five improvements made:

1. Herd histogram uses equal 25-cow steps (the first step was 20 wide, the rest 25), names its axes, gives median and mean, and says how many herds sit at the invented 30-cow floor. The share chart states what the shares are of.
2. Both charts have a table of their figures; processor names in the share table highlight from the keyboard.
3. Collection sites follow the highlight: other processors' sites shrink and grey out, and their names are hidden.
4. The highlight note gives that processor's farms, cows and litres among the farms shown, and can filter to them.
5. The charting code (about 170 kB compressed) downloads only when the charts are first on screen, so phones no longer fetch it on arrival.

Still not verified: a real phone or tablet, Safari, Firefox, a screen reader, a Lighthouse score. Carry forward: the 2026 farm count and district split, the ConsultingWhere logo, and a herd distribution without the pile-up at 30 cows (254 farms, 8%).

**Data recalibration (28 December 2026).** Farms now match the June 2026 census data tables: 3,048 farms with dairy cows, the farms and cows in each herd-size group, and cows by district. Processor shares moved from our assumptions (42/30/10/6/5/4/3) to Irish Farmers Journal estimates for Lakeland, Dale Farm and Tirlan (48/35/5) and our judgement for the rest. The 30-cow floor is gone. This closes the Stage 3 carry-forward notes on the farm count, district split and herd distribution. The ConsultingWhere logo is still outstanding.

## Stage 4 — Scenario engine + impact

`scenario/engine.ts` pure functions + exhaustive unit tests; scenarioStore; Scenarios UI (kind selector; plant / corridor / DVO pickers); FeatureEffect highlighting (affected vivid, rest dimmed); impact readout in InsightsPanel (litres/yr at risk, % of pool, farms, by-processor bars); KPI "% at risk" card activates.

**Gate adds:** scenario numbers in panel, KPI card and map tooltip all derive from `impact()` (spot-check one plant outage by hand against the CSV); engine coverage ~100% branches; e2e runs one scenario end-to-end.

**Stage 4 status (28 December 2026):** built. "Scenarios" in the rail opens a third view in the Insights panel: a collection site closed, a flood corridor or a TB vet area. Affected farms glow and the rest fade; farms are drawn singly while a scenario is on, because a ring cannot show which of its farms are touched. The "At risk" card, a banner over the map, the panel and farm popups all come from `impact()`.

How scenarios and filters combine: filters decide which farms are counted. The card and banner give the share of the milk shown; the panel also gives the share of all milk. Highlighting a processor narrows which farms glow and leaves the figures alone.

Gate: engine coverage 100% of branches; browser tests run a site closure end to end; all 21 scenarios recalculated from the CSV and matched to the litre.

Limits to keep in mind: a site closure assumes each farm supplies its processor's nearest site and nothing can be rerouted; flood corridors are rough lines, not flood maps; a TB area shows milk exposed, not lost.

**Stage 4 review (28 December 2026).** Gate passed. Census figures were checked against the data tables spreadsheet, TB rates against the October 2026 release (the latest published), and the processor share, supplier count and milk volume against their pages. Separately from the app: every farm has its processor's nearest site, the right distance, nearest vet office, TB rate and flood flag; the CSV and `farms.json` agree; eight farms are just outside the simplified district outline (at most 87 m). Five improvements made:

1. The flood corridor's centre line and 6 km band are drawn on the map. Before, the scenario's main assumption could not be seen.
2. "Compare all sites / rivers / vet areas" ranks every choice by milk. Before, choosing a kind of scenario showed nothing until a target was picked.
3. Figures say more exactly what they are: a daily average beside the yearly total (a flood lasts days), "of all milk" when nothing is filtered, and a note that vet areas are approximated.
4. Keyboard focus no longer drops to the top of the page after "Show on map", "Details" or "Clear scenario", and each new result is read out from a region that is always present.
5. On phones the risk card moves to the front of the figures; it was off the screen.

Also fixed: the census table was cited as 5.5a; it is 5.5. Checks: type check, lint, 53 unit tests, 60 browser tests and the production build pass; no axe violations or sideways overflow at 1440×900, 1000×800, 390×780, 320×640 and 780×390. No performance change made the five: choosing a scenario updates the figures in under a second in a software-rendered browser. The browser tests caught one regression in this review: a fixed import of the buffering code grew the first map download from about 2.4 MB to 3.75 MB (before compression). It now loads only when a flood is chosen.

Still not verified: a real phone or tablet, Safari, Firefox, a screen reader, a Lighthouse score. Open points for later: "Show on map" does not zoom to the affected farms, so they are small on a phone; on a phone held sideways Northern Ireland is drawn small; site markers can cover affected farms; flood results need real flood maps and site closures need real collection data.

## Stage 5 — TB risk view + timeline

View switcher live: TB ClassBreaksRenderer (breaks 9/11/13) + its legend, with a note that rates are vet-area figures, not farm results; TimelineBar becomes a real chart fed by a static monthly price/production series file (two stacked single-axis mini-charts, brushing optional); About view rendering assumptions.json; Data view (the rail's Data item) showing data provenance.

**Gate adds:** switching views swaps renderer + legend with no layer rebuild flicker; timeline tooltips formatted (p/l, m litres); About lists every assumption from the file, not hard-coded.

**Stage 5 status (28 December 2026):** built. "TB risk" in the header (or the menu on a phone) recolours the same farms by their vet area's herd incidence, with a key that lists the areas in each class. The bar along the bottom shows DAERA's real monthly milk price and volume from January 2000 to September 2026. "About" lists the assumptions file; "Data" says which datasets are real and gives the milk figures as tables.

Gate results, in a software-rendered browser:

- Switching views three times kept the same four layers, swapped the renderer and key, and drew each class in its key colour.
- The tooltip gives pence a litre and million litres, marked provisional.
- About has an entry for every key in `assumptions.json`.
- No axe violations or sideways overflow at 1440×900, 1280×720, 1000×800, 390×780, 320×640 and 780×390.

Changes from the plan: brushing was replaced by three range buttons (2 years, 5 years, since 2000); the chart starts closed on phones and short screens.

**Price outlook (assessed, not built).** DAERA's methodology describes how past prices are measured; nothing in it looks forward, so it cannot anticipate price changes. It is used to label the figures honestly. A test on the series since 2000 (`scripts/check-price-history.py`) found that the direction of the last three months carried on over the next three 55% of the time, and over six months 43%, so the app makes no forecast. A possible later step is a market indicator such as AHDB's Milk Market Value, which AHDB says moves ahead of farmgate prices by about three months in Great Britain. It would need testing against this series, and a check of AHDB's reuse terms, before anything is shown to farmers.

Not verified: a real phone or tablet, Safari, Firefox, a screen reader, a Lighthouse score.

**Added after Stage 5 (28 December 2026): price calculator.** "What does 1p a litre mean for me?" beside the price figures. A farmer enters cows, and may change the yield, the starting price and the size and direction of the change. It shows the change in milk income a year and in an average month. It is income, not profit, and not a forecast; nothing typed is saved or sent. Stage 6 should include it in the cross-browser, keyboard and screen-reader checks.

## Stage 6 — Hardening, polish, handover

Responsive audit (390px → 4k); keyboard + screen-reader pass (focus order, aria on custom panels, Calcite handles most); `prefers-reduced-motion`; performance pass (manual chunks, lazy insights, bundle report); full Playwright pack across Chromium + WebKit; Lighthouse ≥ 80 perf / ≥ 95 a11y; README quickstart; deploy artefact (`npm run build` output verified under `npm run preview` and hosting target).

**Gate adds:** the full e2e pack green on both engines; a cold `npm ci && npm run build && npm run preview` on a clean clone works from the README alone.

**Stage 6 status (28 December 2026):** built, with two gate items not met. Done: layouts checked from 320px to 3840px; keyboard focus, map name and overlay behaviour fixed; reduced motion; layout shift on load removed (CLS 0.30 to 0.001); "Show on map" zooms to the affected farms; README quickstart and limits. Lighthouse accessibility 100. No manual `@arcgis` chunk: tried, it raised the first download from 821 KB to 3,785 KB gzipped, because it pulls in code that otherwise loads only when used (the map screen is already a separate lazy chunk). Not met: Lighthouse performance 49 desktop and 50 mobile against 80 (measured with no graphics card); the browser pack has run in Chromium only, with a partial WebKitGTK check by hand. The workflow that would run both engines has not been run.

## Out of scope for the demonstrator (later phase)

Real supplier data + auth tiers; road-network routing; live DAERA feeds; multi-sector replication (beef, eggs, horticulture); API backend. The seams for all of these are named in ARCHITECTURE.md — build to the seam, not past it.
