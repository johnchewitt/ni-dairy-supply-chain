import type { Farm } from '../data/loadFarms';
import { impact, rank, type Impact, type Ranked, type Scenario, type ScenarioKind } from '../scenario/engine';
import type { Dataset } from '../data/loadFarms';

/** The only place figures are derived, so the map, cards, legend and list cannot disagree. */
export const HERD_BANDS = [
  { id: 'small', label: 'Under 50 cows', min: 0, max: 49 },
  { id: 'medium', label: '50 to 99 cows', min: 50, max: 99 },
  { id: 'large', label: '100 to 199 cows', min: 100, max: 199 },
  { id: 'xlarge', label: '200 cows or more', min: 200, max: Infinity },
] as const;
export type HerdBandId = (typeof HERD_BANDS)[number]['id'];

/** Empty sets and nulls mean "no filter". */
export interface Filters {
  processors: ReadonlySet<number>;
  lgds: ReadonlySet<string>;
  dvos: ReadonlySet<string>;
  herdBand: HerdBandId | null;
  plant: string | null;
}

export const NO_FILTERS: Filters = { processors: new Set(), lgds: new Set(), dvos: new Set(), herdBand: null, plant: null };

export const isFiltered = (f: Filters) =>
  f.processors.size > 0 || f.lgds.size > 0 || f.dvos.size > 0 || f.herdBand !== null || f.plant !== null;

export function filterFarms(farms: readonly Farm[], f: Filters): readonly Farm[] {
  if (!isFiltered(f)) return farms;
  const band = HERD_BANDS.find((b) => b.id === f.herdBand);
  return farms.filter(
    (farm) =>
      (!f.processors.size || f.processors.has(farm.proc)) &&
      (!f.lgds.size || f.lgds.has(farm.lgd)) &&
      (!f.dvos.size || f.dvos.has(farm.dvo)) &&
      (!band || (farm.herd >= band.min && farm.herd <= band.max)) &&
      (f.plant === null || farm.plant === f.plant),
  );
}

let last: { farms: readonly Farm[]; filters: Filters; result: readonly Farm[] } | null = null;
/** Remembers the last answer, so every surface shares one list. */
export function selectFilteredFarms(farms: readonly Farm[], filters: Filters) {
  if (last?.farms !== farms || last.filters !== filters) last = { farms, filters, result: filterFarms(farms, filters) };
  return last.result;
}

let lastImpact: { all: readonly Farm[]; shown: readonly Farm[]; scenario: Scenario; result: Impact | null } | null = null;
/** Like the filtered list, one answer until something changes. */
export function selectImpact(all: readonly Farm[], shown: readonly Farm[], scenario: Scenario) {
  if (lastImpact?.all !== all || lastImpact.shown !== shown || lastImpact.scenario !== scenario) {
    lastImpact = { all, shown, scenario, result: impact(shown, scenario, selectKpis(all).litres) };
  }
  return lastImpact.result;
}

/** What each kind of scenario can be pointed at. */
export function scenarioChoices(data: Dataset, kind: Exclude<ScenarioKind, 'none'>): Scenario[] {
  if (kind === 'outage') return data.processors.flatMap((p) => p.sites.map((s) => ({ kind, plant: s.name })));
  if (kind === 'flood') return data.corridors.slice(1).map((_, i) => ({ kind, corridor: i + 1 }));
  return distinct(data.farms, 'dvo').map((dvo) => ({ kind, dvo }));
}

let lastRanking: { data: Dataset; shown: readonly Farm[]; kind: ScenarioKind; result: Ranked[] } | null = null;
export function selectRanking(data: Dataset, shown: readonly Farm[], kind: Exclude<ScenarioKind, 'none'>) {
  if (lastRanking?.data !== data || lastRanking.shown !== shown || lastRanking.kind !== kind) {
    lastRanking = { data, shown, kind, result: rank(shown, scenarioChoices(data, kind), selectKpis(data.farms).litres) };
  }
  return lastRanking.result;
}

export function selectKpis(farms: readonly Farm[]) {
  let cows = 0;
  let litres = 0;
  for (const farm of farms) {
    cows += farm.herd;
    litres += farm.litres;
  }
  return { farms: farms.length, cows, litres };
}

export function countByProcessor(farms: readonly Farm[], processors: number) {
  const counts = new Array<number>(processors).fill(0);
  for (const farm of farms) counts[farm.proc] = (counts[farm.proc] ?? 0) + 1;
  return counts;
}

export const distinct = (farms: readonly Farm[], key: 'lgd' | 'dvo') => [...new Set(farms.map((f) => f[key]))].sort((a, b) => a.localeCompare(b, 'en-GB'));

export const SORTS = [
  { id: 'id', label: 'Farm ID' },
  { id: 'lgd', label: 'District' },
  { id: 'herd', label: 'Herd, largest first' },
  { id: 'litres', label: 'Litres, most first' },
  { id: 'km', label: 'Distance, nearest first' },
] as const;
export type SortId = (typeof SORTS)[number]['id'];

/** Searches farm ID and district, then sorts. Farms with no distance go last. */
export function listFarms(farms: readonly Farm[], search: string, sort: SortId) {
  const term = search.trim().toLowerCase();
  const found = term ? farms.filter((f) => f.id.toLowerCase().includes(term) || f.lgd.toLowerCase().includes(term)) : [...farms];
  return found.sort((a, b) => {
    const byId = a.id.localeCompare(b.id);
    if (sort === 'lgd') return a.lgd.localeCompare(b.lgd, 'en-GB') || byId;
    if (sort === 'herd' || sort === 'litres') return b[sort] - a[sort] || byId;
    if (sort === 'km') return (a.km ?? Infinity) - (b.km ?? Infinity) || byId;
    return byId;
  });
}

/** Each supplied processor's part of the milk from these farms, largest first. */
export function processorShares(farms: readonly Farm[], processors: number) {
  const rows = Array.from({ length: processors }, (_, index) => ({ index, farms: 0, litres: 0, pct: 0 }));
  let total = 0;
  for (const farm of farms) {
    const row = rows[farm.proc];
    if (!row) continue;
    row.farms += 1;
    row.litres += farm.litres;
    total += farm.litres;
  }
  return rows
    .filter((r) => r.farms > 0)
    .map((r) => ({ ...r, pct: (r.litres / total) * 100 }))
    .sort((a, b) => b.litres - a.litres || a.index - b.index);
}

const HERD_STEP = 25;
const HERD_TOP = 300;
/** Farms by herd size in steps of 25 cows, so bar heights compare fairly, with one open step at the top. */
export function herdHistogram(farms: readonly Farm[]) {
  const bins: { label: string; from: number; farms: number }[] = [{ label: `1–${HERD_STEP - 1}`, from: 1, farms: 0 }];
  for (let from = HERD_STEP; from < HERD_TOP; from += HERD_STEP) bins.push({ label: `${from}–${from + HERD_STEP - 1}`, from, farms: 0 });
  bins.push({ label: `${HERD_TOP}+`, from: HERD_TOP, farms: 0 });
  for (const farm of farms) {
    bins[Math.min(Math.floor(farm.herd / HERD_STEP), bins.length - 1)]!.farms += 1;
  }
  return bins;
}

/** Herd sizes are skewed by a few very large herds, so the median is given beside the mean. */
export function herdStats(farms: readonly Farm[]) {
  if (!farms.length) return { median: 0, mean: 0 };
  const herds = farms.map((f) => f.herd).sort((a, b) => a - b);
  const mid = herds.length / 2;
  const median = herds.length % 2 ? herds[Math.floor(mid)]! : (herds[mid - 1]! + herds[mid]!) / 2;
  return { median, mean: herds.reduce((a, b) => a + b, 0) / herds.length };
}

/** Isolating a processor highlights it; it does not filter. */
export const isolatedFarms = (farms: readonly Farm[], iso: number | null) => (iso === null ? farms : farms.filter((f) => f.proc === iso));
