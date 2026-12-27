import type { Farm } from '../data/loadFarms';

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
