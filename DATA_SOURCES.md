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
| Dairy cows (June 2026) | 331,835 | DAERA June Agricultural Census 2026 — https://www.daera-ni.gov.uk/news/results-june-agricultural-census-2026 |
| Dairy farms | ~3,050; ~40% of herds >100; mean herd 109 follows from cows ÷ farms | 2025 census as reported by the Irish Farmers Journal (not confirmed) |
| Raw milk 2025 | 2.80bn litres | DAERA agricultural incomes 2025 — https://www.daera-ni.gov.uk/news/northern-ireland-agricultural-incomes-2025 |
| TB annual herd incidence, 12 months to October 2026 | NI 10.01%; Armagh 10.13, Ballymena 8.35, Coleraine 12.14, Dungannon 7.17, Enniskillen 9.24, Londonderry/Strabane 7.96, Mallusk 7.20, Newry 11.26, Newtownards 14.59, Omagh 10.27 | DAERA tuberculosis disease statistics, October 2026 — https://www.daera-ni.gov.uk/sites/default/files/2026-12/Tuberculosis%20-%20monthly%20statistics%20-%20October%202026.pdf |
| Monthly price/production series (timeline, later stage) | e.g. Apr 2026: 33.45 p/l, 265.85m litres | DAERA milk price & production statistics — https://www.daera-ni.gov.uk/articles/milk-price-quality-and-production-statistics |

### Checked on 27 December 2026

- 331,835 dairy cows and 2.8bn litres in 2025: confirmed on the DAERA pages above.
- TB: all ten vet-area rates and the NI rate are published figures. In each, new reactor herds ÷ herds tested gives the stated rate, and the areas add up to the NI counts (2,123 of 21,205 herds).
- Farm count, share of herds over 100 and the district split: **not confirmed**. They are in the 2026 census data tables (Tables 5.5 and 6.6 of the spreadsheet), which DAERA's site does not allow automated tools to fetch. Download it by hand from https://www.daera-ni.gov.uk/publications/agricultural-census-northern-ireland-2026. The Ulster Farmers' Union quotes the 2024 census as 3,133 farms, mean 104.
- Shipped file: 331,835 cows, 2,799,999,985 litres, mean herd 108.8, 39.6% over 100 cows. 254 farms sit at the generator's 30-cow floor, so the small end of the herd distribution is artificial (the herd chart says so). Median herd 83.
- District assignment on the full (unsimplified) outlines: 3,048 of 3,050 farms inside their stated district; SYN2624 is 29 m and SYN2924 1 m outside.

## Processor site positions

Checked on 27 December 2026. Rounded to three decimal places; none is surveyed.

| Site | Lat, lon | Address | Position from | Moved |
|---|---|---|---|---|
| Lakeland, Newtownards | 54.597, -5.723 | 46 Belfast Road BT23 4TU | Food Standards Agency hygiene rating record 1377763 (Open Government Licence) | 1.6 km |
| Lakeland, Artigarvan | 54.856, -7.407 | 47 Berryhill Road BT82 0HN | postcode listing (zestate.co.uk) | 1.6 km |
| Dale Farm, Pennybridge | 54.851, -6.260 | Pennybridge Industrial Estate BT42 3HB | postcode and business listings | 1.7 km |
| Dale Farm, Dunmanbridge | 54.662, -6.722 | 141 Moneymore Road BT80 9UU | business directory listings | 6.2 km |
| Strathroy, Omagh | 54.615, -7.311 | 41 Strathroy Road BT79 7JD | business directory listing, near postcode listing | 4.3 km |
| Leprino, Magheralin | 54.463, -6.248 | 35 Steps Road BT67 0QY | postcode listing (doogal.co.uk) | 5.1 km |

The two cross-border points (Tirlán 54.210, -6.900; Aurivo 54.780, -7.550) are not real sites. Postcode listings for Northern Ireland derive from data with licence limits on commercial use; before a funded or commercial release, confirm positions with the processors or against Pointer. Moving the sites changed the modelled processor for 71 farms and the nearest plant for 104.

## Assumptions awaiting replacement (flag in UI as "modelled")

| Assumption | Replace with |
|---|---|
| LGD distribution of dairy farms | DAERA census LGD/DEA table (open data) |
| Processor volume shares (Lakeland 42, Dale Farm 30, Strathroy 10, Tirlán 6, Leprino 5, Aurivo 4, Other 3) | Purchaser returns / processor data under agreement |
| Farm→processor assignment (gravity model) | Real supplier lists from participating processors |
| Flood corridors (3 illustrative polylines) | DfI Rivers flood maps |
| Farm TB area (nearest approximate office point) | DAERA Divisional Veterinary Office boundaries |

## Later-phase sources (not in this repo)

Processor supplier locations and routes (data-sharing agreement); DAERA dairy register and purchaser-coded locations (agreement); UPRN geocoding via Pointer. Public views aggregate to catchment/DEA; farm-level detail never ships to the client in the public app. Design the data layer so these arrive via API later without UI changes.

## Regeneration

`scripts/generate-farms.py` (seed 42) builds the dataset, processors and assumptions files. It needs the fuller district outline from https://github.com/martinjc/UK-GeoJSON (`json/administrative/ni/lgd.json`). Run it, then `scripts/keep-farms-on-land.py`; the commands are at the top of the script. The list of ids seen on water holds only while farm positions are unchanged (same seed, farm count and district split), so repeat that visual check after changing any of those. Then run the unit tests, which assert the totals above, each farm's TB rate and each farm's nearest site.
