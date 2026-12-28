# DATA_SOURCES.md — NI Dairy Supply Chain Demonstrator

Everything the app consumes, where it came from, and what is synthetic versus published. If the schema changes, change this file in the same commit.

## Headline rule

**Every farm record is synthetic.** The dataset is scaled to published figures for the NI dairy sector (census counts exactly; processor shares to industry estimates and, in part, our judgement) but no row is a real farm, no location is a real holding, and no farm→processor link is a real commercial relationship. The UI must say so on every screen (SYNTHETIC DATA badge) and in every popup ("(synthetic)").

## Files (ship in /public/data/)

### farms.json  (3,048 records)

Compact format: `{ cols, processors, floods, rows }` where `rows` is an array of arrays matching `cols`:

| col | type | meaning |
|---|---|---|
| id | string | `SYNnnnn` synthetic identifier |
| lat, lon | number | WGS84; placed on dry land inside real council-district polygons, NOT real holdings |
| lgd | string | council district (11 LGDs, display names) |
| dvo | string | nearest DAERA Divisional Veterinary Office area (10) |
| herd | int | cows; matches the census count of farms and cows in each size group (see below) |
| litres | int | annual production; calibrated to 2.80bn total |
| proc | int | index into `processors` array |
| plant | string | assigned collection site (nearest site of assigned processor) |
| km | number\|null | great-circle km to that site; null for Other/direct |
| tb | number | annual TB herd incidence % of the farm's DVO |
| flood | int | 0 none; 1–3 = index into `floods` (illustrative corridors) |

### processors.json / processors.csv

Processor → sites (name, lat, lon) + the volume share the farms were built to. Sites are real public plant locations (Artigarvan, Newtownards, Pennybridge Ballymena, Dunmanbridge Cookstown, Omagh, Magheralin) plus two cross-border collection anchors (Tirlán, Aurivo) standing in for ROI processing.

### lgd_simplified.json

11 council-district polygons, simplified to ~250m tolerance, WGS84. Source: OSNI/LPS boundaries via the UK-GeoJSON compilation (https://github.com/martinjc/UK-GeoJSON). Used for the outlines and spatial allocation. The compilation's licence requires this statement to be kept, and the app shows it under Sources: "Contains Ordnance Survey, Office for National Statistics, National Records Scotland and LPS data © Crown copyright and database right 2016", Open Government Licence v3.0.

Known fit: farms were allocated with the compilation's fuller outline and moved off water using this simplified one. Tested on 27 December 2026, 9 farms lie up to 87 m outside their district on the simplified outline, and 2 lie up to 29 m outside on the fuller one.

### Keeping farms out of the water (added 27 December 2026)

Council districts take in Lough Neagh, Lough Erne and some sea loughs, so points scattered across them could land in water. `scripts/keep-farms-on-land.py` moves those farms to dry land in the same district and recalculates DVO, TB rate, flood corridor, plant site and distance. Herd, litres and processor do not change.

- Coastline and large loughs: GSHHG full resolution (Wessel and Smith), LGPL, via the `basemap-data-hires` Python package. The part around Northern Ireland is kept in `data-src/water_ni.json`, which a unit test checks every farm against.
- That outline misses small loughs, reservoirs, wide rivers and some bays. Farms found on water by looking against the OpenStreetMap basemap are listed by id in the script and moved too. The unit test does not cover these, so repeat that look after regenerating the data.
- Small streams and ponds are not checked.

### assumptions.json

Machine-readable log of every assumption: farms per district, processor shares and their basis, gravity λ (35km), TB values and whether each is cited or estimated, flood-corridor caveat, and the corridors themselves: `flood_lines` (each corridor's centre line as `[lat, lon]` points, keyed by the names in `farms.json`) and `flood_buffer_km` (6). The farm popup and the Sources note read `tb_period` and `tb_incidence_by_dvo` (`pct`, `status`: `cited` or `estimated`) from it, so each TB rate is labelled as a published figure or our estimate. A unit test checks every farm's `tb` against it, and another that every farm's `flood` flag matches the distance to those lines. The map draws the chosen corridor's line and band from them. The About view renders the whole file, so a new key appears there without a code change; give it a plain heading in `components/info/Value.tsx`. The totals quoted in the Sources note are typed into `SourceNote.tsx`; change them there when recalibrating.

### milk_series.json  (real figures, added in Stage 5)

Northern Ireland's milk price and raw milk volume by month, January 2000 to September 2026, from DAERA's "Milk Price and Production" tables (National Statistics, released 3 December 2026, © Crown copyright). These are published figures, not synthetic ones, and they are not scaled to the invented farms.

| key | meaning |
|---|---|
| source, url, released, from, to | where the figures came from and what they cover |
| price_ppl | pence per litre, one per month from `from`; value of all raw milk bought divided by litres, bonuses paid so far included, transport taken off |
| production_m_litres | million litres, one per month |
| price_provisional_months, production_provisional_months | how many of the latest months DAERA marks provisional (12 and 1) |
| annual_price_ppl | DAERA's own yearly averages, one per year (the latest year is the months so far). Recomputing them from the monthly values differs by up to 0.06p, so they are shipped as published |
| notes | how to read the price, in our words, from DAERA's methodology paper |
| outlook_note | why the chart is not a forecast, with the figures from `scripts/check-price-history.py` |

The monthly volumes add to 2.82bn litres for 2025; the farms are calibrated to the 2.80bn in DAERA's agricultural incomes release.

To refresh after a new release: download the spreadsheet from DAERA by hand, run `python3 -I scripts/build-milk-series.py <spreadsheet.xlsx> <release date>`, then `python3 -I scripts/check-price-history.py`, and copy its figures into `outlook_note`. Then run the unit tests, which assert published values from the release named above; update them with the new one.

The price calculator starts from the latest month's price and from a yield of 8,400 litres a cow: the farms' 2.80bn litres over 331,835 cows, to the nearest 100. It is worked out from the data, not typed in, and the farmer can change both. The two totals come from different years (2025 milk, June 2026 cows), so it is a starting point, not a published yield.

### provenance.json

The list shown by the Data button: `datasets[]` of `name`, `kind` (`Synthetic`, `Published`, `Estimate`, `Approximate` or `Illustrative`), `what`, `source`, optional `url`, `as_of`. Typed by hand. Keep it in step with this file.

## Calibration targets (checked 28 December 2026)

| Target | Value | Source |
|---|---|---|
| Farms with dairy cows (June 2026) | 3,048, with farms and cows in ten herd-size groups; 1,263 have 100 cows or more | DAERA Agricultural Census 2026 data tables, Table 5.5 |
| Dairy cows (June 2026) | 331,835, by council district | the same, Table 6.6b |
| Dairy-type farm businesses by district | 2,492 (Belfast and Lisburn suppressed) | the same, Table 6.3b |
| Raw milk 2025 | 2.80bn litres | DAERA agricultural incomes 2025 — https://www.daera-ni.gov.uk/news/northern-ireland-agricultural-incomes-2025 |
| TB annual herd incidence, 12 months to October 2026 | NI 10.01%; Armagh 10.13, Ballymena 8.35, Coleraine 12.14, Dungannon 7.17, Enniskillen 9.24, Londonderry/Strabane 7.96, Mallusk 7.20, Newry 11.26, Newtownards 14.59, Omagh 10.27 | DAERA tuberculosis disease statistics, October 2026 — https://www.daera-ni.gov.uk/sites/default/files/2026-12/Tuberculosis%20-%20monthly%20statistics%20-%20October%202026.pdf |
| Monthly price/production series (timeline) | e.g. Sep 2026: 37.04 p/l, 196.33m litres | DAERA milk price & production statistics — https://www.daera-ni.gov.uk/articles/milk-price-quality-and-production-statistics |

The census values are typed into `data-src/census_2026.json` from the data tables spreadsheet, downloaded by hand. Publication page: https://www.gov.uk/government/statistics/june-agricultural-and-horticultural-census-northern-ireland-2026

### Processor shares: estimates, not published processor figures

| Processor | Share of milk used | Basis |
|---|---|---|
| Lakeland Dairies | 48% | Irish Farmers Journal, 5 December 2026 ("nearly half") |
| Dale Farm | 35% | the same |
| Tirlan | 5% | the same (its best estimate) |
| Strathroy Dairy | 5% | our judgement |
| Leprino Foods | 5% | our judgement |
| Aurivo | 1.5% | our judgement |
| Other/direct | 0.5% | our judgement |

- Farmers Journal: https://www.farmersjournal.ie/more/northern-ireland/tirlan-leads-on-five-year-average-in-ni-943090
- A cross-check, older and in ranges: the Competition and Markets Authority's Lakeland/LacPatrick decision (2016 to mid-2018 buying shares: Lakeland with LacPatrick 40–50%, Dale Farm 30–40%, Glanbia Cheese, now Leprino, 10–20%, Strathroy 5–10%, Aurivo 0–5%) — https://assets.publishing.service.gov.uk/media/5c8bd895ed915d07ac4242b5/Lakeland_LacPatrick_-_full_text_decision.pdf. Our 5% for Leprino is below that range.
- Dale Farm reported 1,235 Northern Ireland suppliers for the year to March 2025 (https://www.farmersjournal.ie/dale-farm-net-assets-top-175m-894087). The data gives it 1,225 farms.
- Farm counts for the other processors follow from the shares and are not evidence of anything.

### What is modelled

- Each farm's position, herd size within its census group, milk volume and processor.
- Farm numbers by district: Table 6.3b scaled up to 3,048, with Belfast and Lisburn split by cows.
- The census counts farms with dairy cows. Some, especially the 165 with under 10 cows, may not sell milk; here every farm supplies a processor.
- Milk a cow varies around the average of 8,438 litres that the two totals give.

### Shipped file

3,048 farms, 331,835 cows, 2.80bn litres, mean herd 109, median 84. District assignment and water checks are covered by the unit tests and the notes above.

## What the scenarios assume

| Scenario | Farms counted | What it does not do |
|---|---|---|
| Site closed | Those assigned to that site (their processor's nearest) | No rerouting or spare capacity; real collection depends on product and capacity, so these are the roughest figures |
| Flood | Those within 6 km of a rough line along the river, shaded on the map | Not a flood map; says nothing about roads actually closing. A flood lasts days, so read the daily average, not the yearly total |
| TB area | Those put with that vet area's office, the nearest of ten approximate points, not a mapped boundary | Not lost milk: DAERA says a restricted herd can still sell pasteurised milk, except from reactors (https://www.daera-ni.gov.uk/articles/tb-dairy-herds). The expected-breakdown count applies the area's rate for all cattle herds to these farms |

Each result also gives a daily average, the year's milk divided by 365. Real output is seasonal and usually higher in late spring. "Compare all" ranks every site, river or vet area with the same calculation.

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
| Farm numbers by district, and positions within a district | DAERA census DEA or ward tables |
| Processor volume shares (estimates above) | Purchaser returns / processor data under agreement |
| Farm→processor assignment (gravity model) | Real supplier lists from participating processors |
| Flood corridors (3 illustrative polylines) | DfI Rivers flood maps |
| Farm TB area (nearest approximate office point) | DAERA Divisional Veterinary Office boundaries |

## Later-phase sources (not in this repo)

Processor supplier locations and routes (data-sharing agreement); DAERA dairy register and purchaser-coded locations (agreement); UPRN geocoding via Pointer. Public views aggregate to catchment/DEA; farm-level detail never ships to the client in the public app. Design the data layer so these arrive via API later without UI changes.

## Regeneration

Three scripts, run in this order from the repository root; the commands are at the top of each.

1. `scripts/generate-farms.py` (seed 42) places the farms. It needs the fuller district outline from https://github.com/martinjc/UK-GeoJSON (`json/administrative/ni/lgd.json`).
2. `scripts/keep-farms-on-land.py` moves farms off water.
3. `scripts/calibrate-to-census.py` sets the farm count, herd sizes, district cow totals, milk and processors, keeping the checked positions and adding 228 beside existing farms. It will not run twice on the same files.

The list of ids seen on water in step 2 holds only while step 1's positions are unchanged. Step 3's added farms sit 60 to 150 m from existing ones and are checked against the land outline, not by eye. Then run the unit tests, which assert the census figures, the shares, each farm's TB rate and each farm's nearest site.
