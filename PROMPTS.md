# PROMPTS.md — staged build prompts for the NI Dairy Supply Chain Demonstrator

How to use: run these in Claude Code from the repo root, in order, one at a time. Each stage has a **Build** prompt and a **Verify** prompt — always run the Verify prompt (in a fresh session if possible, so it can't assume good faith) before moving on. If Verify fails, feed its findings back with the Fix prompt at the bottom, then re-run Verify.

Before Prompt 0, put in the repo root: CLAUDE.md, ARCHITECTURE.md, DATA_SOURCES.md, ROADMAP.md, this file; the data files (farms.json / csv, processors.csv, lgd_simplified.json, assumptions.json) in `data-src/`; and `consultingwhere-logo.svg` in `assets-src/` when you have it.

---

## Prompt 0 — Foundation

> Read CLAUDE.md, ARCHITECTURE.md and ROADMAP.md in full before writing anything. Implement **Stage 0 only** — do not build the map, charts or any data loading yet.
>
> 1. Scaffold Vite + React 19 + TypeScript (strict) per CLAUDE.md. Install the pinned stack; verify `npm ls @arcgis/core @arcgis/map-components @esri/calcite-components` shows no peerDependency warnings — if it does, stop and resolve versions first, then append the exact resolved versions to CLAUDE.md as instructed.
> 2. Create `src/theme/tokens.css` and `calcite-overrides.css` exactly from CLAUDE.md's token table; wire the three @fontsource families; set up the dark app class on <html>.
> 3. Build the full layout shell from CLAUDE.md's layout contract with placeholder content: header (text wordmark fallback if the logo file is absent, SYNTHETIC DATA badge, disabled view switcher), left nav rail, collapsible filter panel (empty state inside), map region placeholder, floating KPI skeleton cards, bottom timeline placeholder bar, right insights panel (empty state). Add the branded loading splash and a root ErrorBoundary rendering the shared ErrorState.
> 4. Add the shared LoadingState / ErrorState / EmptyState components in `components/common/` — they will be reused everywhere, so style them properly now.
> 5. Configure eslint, vitest, and a Playwright project with one test: app boots, no console errors, header badge visible.
> 6. Finish with `npm run typecheck && npm run build && npm run test` all green, and tell me the dev-server URL, what you verified in the browser, and anything you deferred.

## Prompt 0-V — Verify Foundation

> Act as a sceptical reviewer of Stage 0; change nothing except what's needed to report. Run `npm ci`, `npm run typecheck`, `npm run build`, `npm run test`, `npm run test:e2e`. Start `npm run preview` and check in the browser at 1440px, 1024px and 390px: layout matches CLAUDE.md's contract; both side panels collapse and reopen; the SYNTHETIC badge is visible at all widths; dark theme has no unstyled white flashes on load; keyboard focus is visible on every interactive control. Confirm no hex colours exist outside tokens.css (`grep -rn "#[0-9a-fA-F]\{6\}" src --include="*.tsx"`), no `any` in src, and the dependency versions table was appended to CLAUDE.md. Report PASS/FAIL per ROADMAP Stage 0 gate item with evidence (command output, screenshots), and a ranked fix list for any FAIL.

---

## Prompt 1 — Map core + data layer

> Read CLAUDE.md §Hard rules and ARCHITECTURE.md §Map integration again, then implement **Stage 1 only**.
>
> 1. Copy the data files from `data-src/` into `public/data/`. Write `src/data/schema.ts` (zod) and `loadFarms.ts` per ARCHITECTURE.md; wire `dataStore` with loading/error/ready and a Retry action. Add a Vitest calibration test asserting the shipped file's totals against DATA_SOURCES.md (3,050 farms, 330,673 cows, 2.80bn litres ±0.5%).
> 2. Replace the map placeholder with `<arcgis-map>` (dark basemap per CLAUDE.md), mounted once per ARCHITECTURE.md's rules: no ArcGIS objects in React state, view in a ref, `arcgisViewReadyChange` flips uiStore.mapReady.
> 3. Build the farms client-side FeatureLayer (UniqueValueRenderer on processor with the token palette, size visual variable on litres), the plant-sites GraphicsLayer with labels, the LGD outline layer, and popups with en-GB formatted values and a "(synthetic)" tag.
> 4. Map loading skeleton until view ready; map-region ErrorState overlay if the basemap or data fails, with the rest of the shell still usable.
> 5. Extend Playwright: view-ready fires, at least one farm graphic hit-tests, popup opens on click, zero console errors.
> Also build the basemap picker described in ROADMAP.md Stage 1, with the choice held in uiStore and halos on points, sites and outlines.
> 6. Gate: typecheck, build, unit + e2e green; tell me exactly what you saw in the browser (not what should happen).

## Prompt 1-V — Verify Map core

> Sceptical reviewer for Stage 1. Run the full command gate, then in the browser: confirm the dark basemap tiles actually render and ~3,050 coloured points appear over Northern Ireland (screenshot); click three farms in different counties and check popup values against the same ids in data-src/farms CSV; confirm plant diamonds and LGD outlines; throttle to offline in devtools, reload → data ErrorState with working Retry, no blank screen, no uncaught rejections. Check for the classic failures: MapView re-created on React re-render (add a temporary render counter or check for duplicate WebGL contexts), ArcGIS objects in React state (grep stores), whole-barrel @arcgis imports. Run the calibration test and quote its numbers. Test the basemap picker: each of the five renders with attribution, the view, layers and MapView instance survive switching, points stay legible (screenshot each), and it works by keyboard and at 390px. Report PASS/FAIL per gate item with evidence and a ranked fix list.

---

## Prompt 2 — KPIs + filters

> Implement **Stage 2 only** per ROADMAP.md. filterStore + selectors in `state/` (ARCHITECTURE.md shapes); FilterPanel live with processor, council district, herd band and DVO controls plus Clear all (Calcite inputs, labelled); KPI cards computed from `selectKpis` with animated number transitions (respect prefers-reduced-motion); apply filters as a FeatureFilter on the layer view — never rebuild the layer; legend bottom-left with per-processor counts; full empty-state path when filters match zero farms. One source of truth: map, KPIs and legend must all read the same selectors. Also build the supplier view described in ROADMAP.md Stage 2: processor or plant-site selection (panel and map click) held in the shared stores, and a searchable, sortable list of the supplying farms driven by the same selectors, with zoom on row choice and a SYNTHETIC label. Gate commands green; demonstrate one filter combination's numbers by cross-checking the CSV.

## Prompt 2-V — Verify KPIs + filters

> Sceptical reviewer for Stage 2. Command gate first. Then: apply three filter combinations and independently verify counts/litres with a quick script against public/data/farms.json — the map count, KPI cards and legend must agree exactly with your script; drive filters to zero matches and confirm every surface shows its empty state with a working "Clear filters"; toggle panel collapse at 390px and confirm filters remain reachable via the rail overlay. Test the supplier view: for one processor and one site, the list rows and totals match your script exactly, map click and panel selection give the same result, Other/direct shows no distance, and it is usable at 390px. Check FeatureFilter is used (no layer rebuild — watch network/console on filter change). Extend e2e if gaps found. PASS/FAIL per gate item, evidence, ranked fixes.

---

## Prompt 3 — Insights + charts

> Implement **Stage 3 only**. `theme/echartsTheme.ts` from tokens; `useEChart` hook per ARCHITECTURE.md (tree-shaken imports, ResizeObserver, dispose on unmount); InsightsPanel charts: processor share horizontal bars with direct value labels, herd-size histogram; both from the shared selectors; legend/chart click-to-isolate writes `uiStore.iso`, map dims non-isolated via FeatureEffect and charts re-rank; chart-level loading/empty states; ErrorBoundary per panel so a chart crash never blanks the map. No dual-axis charts anywhere. Gate green; describe the isolate interaction as actually observed.

## Prompt 3-V — Verify Insights

> Sceptical reviewer for Stage 3. Command gate. In browser: isolate each processor in turn — map, share bars and histogram must change together from one store value, and a second click restores; resize the window and collapse/reopen the panel — charts must resize without distortion or leaks (check `echarts` instances disposed on unmount via heap snapshot or instance count); kill chart data (temporarily corrupt a selector in devtools or test) → panel shows ErrorState, map unaffected. Verify chart colours come from the shared theme (no hex in chart options), bars have direct labels, and values match the CSV for one spot-checked processor. PASS/FAIL, evidence, ranked fixes.

---

## Prompt 4 — Scenarios

> Implement **Stage 4 only**. `scenario/engine.ts` pure TS per ARCHITECTURE.md with exhaustive Vitest coverage (empty inputs, Other/direct farms with null plant, scenario+filter combinations); scenarioStore; Scenarios UI from the nav rail: kind selector plus plant / flood-corridor / DVO pickers; FeatureEffect: affected farms vivid with risk-colour ring, others dimmed; impact readout in InsightsPanel (litres/yr at risk, % of 2.80bn pool, farm count, by-processor bars) and the KPI "% at risk" card activates; clearing the scenario restores everything. All displayed impact numbers must come from `impact()` — no second computation anywhere. Gate green; hand-verify one plant outage against the CSV and show the arithmetic.

## Prompt 4-V — Verify Scenarios

> Sceptical reviewer for Stage 4. Command gate; quote engine coverage (aim ~100% branches). Independently recompute one outage, one flood and one TB scenario with a script against farms.json and compare to the UI readout to the litre; run scenario + active filters together and confirm defined, consistent behaviour (document which the UI says wins); check Other/direct farms never crash the outage path; confirm the e2e pack covers one full scenario journey. Try to break it: switch scenario kinds rapidly, clear mid-animation, filter to zero then apply a scenario. PASS/FAIL, evidence, ranked fixes.

---

## Prompt 5 — TB view + timeline

> Implement **Stage 5 only**. View switcher goes live: TB risk view swaps to the ClassBreaksRenderer (breaks 9/11/13, blue-cyan ramp from tokens) and swaps the legend, no layer rebuild; say in the TB legend that rates are vet-area figures, not farm results, with the period from assumptions.json; TimelineBar becomes two stacked single-axis mini-charts (farm-gate price p/l, monthly production m litres) from a new static series file you create in public/data/ with values from DATA_SOURCES.md's source (label it clearly with its as-of date); About view renders assumptions.json and the provenance table — nothing hard-coded. Gate green.

## Prompt 5-V — Verify TB view + timeline

> Sceptical reviewer for Stage 5. Command gate. Switch views repeatedly — no flicker, no duplicate layers (inspect view.map.layers count), legend always matches the active renderer, and TB class colours match tokens; confirm the vet-area caveat and period are visible, with the period sourced from assumptions.json (change the file, reload, text changes); timeline tooltips formatted en-GB with units; About lists every key in assumptions.json. Accessibility spot-check: view switcher and timeline are keyboard operable. PASS/FAIL, evidence, ranked fixes.

---

## Prompt 6 — Hardening + handover

> Implement **Stage 6 only** per ROADMAP.md: responsive audit 390px→4k and fixes; keyboard/screen-reader pass; prefers-reduced-motion respected everywhere including ECharts animation; performance pass (manual @arcgis chunk, lazy insights, print the bundle visualiser summary); full Playwright pack on Chromium + WebKit; Lighthouse run with scores reported (target ≥80 perf, ≥95 a11y); README.md quickstart; verify a clean-clone cold start (`npm ci && npm run build && npm run preview`) using only the README. List every known limitation honestly in the README under "Demonstrator limits".

## Prompt 6-V — Final acceptance

> You are doing final acceptance, not a code review. Fresh clone, README-only cold start. Run everything: typecheck, lint, unit, e2e both engines, build, preview. Then a 15-minute exploratory session as three users: a DAERA assessor (does the value story land in 2 minutes? is SYNTHETIC unmistakable?), a processor ops manager (run my plant outage; are the numbers credible and traceable to About?), a farmer on a phone at 390px (can I find my district and see who collects nearby?). File every defect with severity (blocker / major / polish), verify the three Stage-gate carryover invariants one last time (map loads clean, one-source-of-truth numbers, build passes), and give a ship / don't-ship recommendation with reasons.

---

## Fix prompt (use after any failed Verify)

> Here is the Verify report: [paste]. Fix the FAIL items only, in the ranked order given — no refactors, no new features, no "while I'm here" changes. For each fix state cause → change → proof (command output or what you observed in the browser). Finish by re-running the full stage gate and reporting it green.
