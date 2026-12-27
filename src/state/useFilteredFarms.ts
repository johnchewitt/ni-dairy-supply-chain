import type { Farm } from '../data/loadFarms';
import { useDataStore } from './dataStore';
import { useFilterStore } from './filterStore';
import { selectFilteredFarms } from './selectors';

const NONE: readonly Farm[] = [];

export function useFilteredFarms() {
  const farms = useDataStore((s) => s.data?.farms ?? NONE);
  const filters = useFilterStore((s) => s.filters);
  return selectFilteredFarms(farms, filters);
}
