# DATA_SOURCES.md — NI Dairy Supply Chain Demonstrator

Everything the app consumes, where it came from, and what is synthetic versus published. If the schema changes, change this file in the same commit.

## Headline rule

**Every farm record is synthetic.** The dataset reproduces the published *shape* of the NI dairy sector exactly (totals, distributions, shares) but no row is a real farm, no location is a real holding, and no farm→processor link is a real commercial relationship. The UI must say so on every screen (SYNTHETIC DATA badge) and in every popup ("(synthetic)").

## Files (ship in /public/data/)

### farms.json  (~3,050 records)

Compact format: `{ cols, processors, floods, rows }` where `rows` is an array of arrays matching `cols`:

| col | type | meaning |
|---|---|---|
| id | string | `SYNnnnn` synthetic identifier |
| lat, lon | number | WGS84; placed on dry land inside real council-district polygons, NOT real holdings |
| lgd | string | council district (11 LGDs, display names) |
| dvo | string | nearest DAERA Divisional Veterinary Office area (10) |
| herd | int | cows; lognormal, calibrated (see below) |
| litres | int | annual production; calibrated to 2.80bn total |
| proc | int | index into `processors` array |
| plant | string | assigned collection site (nearest site of assigned processor) |
| km | number\|null | great-circle km to that site; null for Other/direct |
| tb | number | annual TB herd incidence % of the farm's DVO |
| flood | int | 0 none; 1–3 = index into `floods` (illustrative corridors) |

### processors.json / processors.csv

Processor → sites (name, lat, lon) + assumed volume share. Sites are real public plant locations (Artigarvan, Newtownards, Pennybridge Ballymena, Dunmanbridge Cookstown, Omagh, Magheralin) plus two cross-border collection anchors (Tirlán, Aurivo) standing in for ROI processing.

### lgd_simplified.json

11 council-district polygons, simplified to ~250m tolerance, WGS84. Source: OSNI/LPS boundaries via the UK-GeoJSON compilation (https://github.com/martinjc/UK-GeoJSON). Used for the outlines and spatial allocation. The compilation's licence requires this statement to be kept, and the app shows it under Sources: "Contains Ordnance Survey, Office for National Statistics, National Records Scotland and LPS data © Crown copyright and database right 2016", Open Government Licence v3.0.

Known fit: farms were allocated with the compilation's fuller outline and moved off water using this simplified one. Tested on 27 December 2026, 9 farms lie up to 87 m outside their district on the simplified outline, and 2 lie up to 29 m outside on the fuller one.

### Keeping farms out of the water (added 27 December 2026)

Council districts take in Lough Neagh, Lough Erne and some sea loughs, so points scattered across them could land in water. `scripts/keep-farms-on-land.py` moves those farms to dry land in the same district and recalculates DVO, TB rate, flood corridor, plant site and distance. Herd, litres and processor do not change.

- Coastline and large loughs: GSHHG full resolution (Wessel and Smith), LGPL, via the `basemap-data-hires` Python package. The part around Northern Ireland is kept in `data-src/water_ni.json`, which a unit test checks every farm against.
- That outline misses small loughs, reservoirs, wide rivers and some bays. Farms found on water by looking against the OpenStreetMap basemap are listed by id in the script and moved too. The unit test does not cover these, so repeat that look after regenerating the data.
- Small streams and ponds are not checked.

### assumptions.json

Machine-readable log of every assumption: LGD weights, processor shares, gravity λ (35km), TB values and whether each is cited or estimated, flood-corridor caveat. The farm popup and the Sources note read `tb_period` and `tb_incidence_by_dvo` (`pct`, `status`: `cited` or `estimated`) from it, so each TB rate is labelled as a published figure or our estimate. A unit test checks every farm's `tb` against it. The Stage 5 About view will render the whole file. The totals quoted in the Sources note are typed into `SourceNote.tsx`; change them there when recalibrating.

## Calibration targets (published, December 2026)

| Target | Value | Source |
|---|---|---|
| Dairy cows (June 2025) | 330,673 | DAERA/NISRA Agricultural Census 2025 — https://www.daera-ni.gov.uk/articles/agricultural-census-northern-ireland |
| Dairy farms | ~3,050; mean herd 108; ~40% of herds >100 | census reporting (Irish Farmers Journal from DAERA census) |
| Raw milk 2025 | 2.80bn litres | DAERA agricultural incomes (TIFF) 2025 release |
| NI TB annual herd incidence | 9.57% (12 months to about March 2026; the page does not state the window); Newtownards 13.90%, Coleraine 10.74% published; the other 8 DVOs are **our estimates** | DAERA figures as reported by the Irish Farmers Journal, 6 May 2026 — https://www.farmersjournal.ie/more/northern-ireland/ni-tb-rates-continue-on-a-downward-trend-914531 |
| Monthly price/production series (timeline, later stage) | e.g. Apr 2026: 33.45 p/l, 265.85m litres | DAERA milk price & production statistics — https://www.daera-ni.gov.uk/articles/milk-price-quality-and-production-statistics |

### Checked on 27 December 2026

- 330,673 dairy cows (June 2025 census): confirmed at https://www.daera-ni.gov.uk/news/results-june-agricultural-census-2025. The June 2026 census reports 331,835 and is **not yet applied**.
- 2.8bn litres in 2025: confirmed at https://www.daera-ni.gov.uk/news/northern-ireland-agricultural-incomes-2025.
- Farm count, mean herd and share of herds over 100: **not confirmed** against a DAERA table. The Ulster Farmers' Union quotes the 2024 census as 3,133 farms, mean 104.
- TB: newer figures to June 2026 (NI 9.51%, Newtownards 13.52%, Coleraine 11.16%) are **not yet applied**.
- Shipped file: 330,673 cows, 2,799,999,989 litres, mean herd 108.4, 39.3% over 100 cows. 256 farms sit at the generator's 30-cow floor, so the small end of the herd distribution is artificial.
- Processor site positions are approximate, typed by hand and not surveyed.

## Assumptions awaiting replacement (flag in UI as "modelled")

| Assumption | Replace with |
|---|---|
| LGD distribution of dairy farms | DAERA census LGD/DEA table (open data) |
| Processor volume shares (Lakeland 42, Dale Farm 30, Strathroy 10, Tirlán 6, Leprino 5, Aurivo 4, Other 3) | Purchaser returns / processor data under agreement |
| Farm→processor assignment (gravity model) | Real supplier lists from participating processors |
| Flood corridors (3 illustrative polylines) | DfI Rivers flood maps |
| DVO TB values other than Newtownards & Coleraine | DAERA TB statistics tables |

## Later-phase sources (not in this repo)

Processor supplier locations and routes (data-sharing agreement); DAERA dairy register and purchaser-coded locations (agreement); UPRN geocoding via Pointer. Public views aggregate to catchment/DEA; farm-level detail never ships to the client in the public app. Design the data layer so these arrive via API later without UI changes.

## Regeneration

The dataset is produced by `generate.py` (kept alongside the delivered data files; seed 42, re-runnable in seconds). To regenerate after changing an assumption: edit the constants at the top, run, copy outputs into /public/data/ and data-src/, run `scripts/keep-farms-on-land.py` (its list of ids seen on water applies to the current output only), update assumptions.json — and re-run the Vitest calibration test, which asserts the totals above against the shipped file.
