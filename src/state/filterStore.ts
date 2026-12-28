import { create } from 'zustand';
import { NO_FILTERS, type Filters, type HerdBandId } from './selectors';

interface FilterState {
  filters: Filters;
  toggleProcessor: (index: number) => void;
  /** Replaces any processor choice with this one. */
  onlyProcessor: (index: number) => void;
  toggleLgd: (name: string) => void;
  toggleDvo: (name: string) => void;
  setHerdBand: (band: HerdBandId | null) => void;
  setPlant: (plant: string | null) => void;
  clearAll: () => void;
}

function toggled<T>(set: ReadonlySet<T>, value: T) {
  const next = new Set(set);
  if (!next.delete(value)) next.add(value);
  return next;
}

export const useFilterStore = create<FilterState>((set) => ({
  filters: NO_FILTERS,
  // A site belongs to one processor, so choosing either one replaces the other.
  toggleProcessor: (i) => set(({ filters }) => ({ filters: { ...filters, plant: null, processors: toggled(filters.processors, i) } })),
  setPlant: (plant) => set(({ filters }) => ({ filters: { ...filters, plant, processors: plant === null ? filters.processors : new Set() } })),
  onlyProcessor: (index) => set(({ filters }) => ({ filters: { ...filters, plant: null, processors: new Set([index]) } })),
  toggleLgd: (name) => set(({ filters }) => ({ filters: { ...filters, lgds: toggled(filters.lgds, name) } })),
  toggleDvo: (name) => set(({ filters }) => ({ filters: { ...filters, dvos: toggled(filters.dvos, name) } })),
  setHerdBand: (herdBand) => set(({ filters }) => ({ filters: { ...filters, herdBand } })),
  clearAll: () => set({ filters: NO_FILTERS }),
}));
