import { create } from 'zustand';
import { DEFAULT_BASEMAP, type BasemapId } from '../map/basemaps';

export type PanelName = 'filters' | 'insights' | 'timeline';
export type SidePanelName = Exclude<PanelName, 'timeline'>;
export type InsightsTab = 'charts' | 'farms' | 'scenario';
/** What the farm colours show: who each farm supplies, or the TB rate of its vet area. */
export type MapView = 'chain' | 'tb';
export type InfoDialogName = 'about' | 'data' | 'calculator';

interface UiState {
  narrow: boolean;
  view: MapView;
  setView: (view: MapView) => void;
  dialog: InfoDialogName | null;
  openDialog: (dialog: InfoDialogName) => void;
  closeDialog: () => void;
  basemap: BasemapId;
  setBasemap: (basemap: BasemapId) => void;
  /** Whether nearby farms are drawn as one ring when zoomed out. */
  grouped: boolean;
  setGrouped: (grouped: boolean) => void;
  open: Record<PanelName, boolean>;
  /** Side panels as they were before the screen became narrow, restored when it widens. */
  saved: Record<SidePanelName, boolean>;
  setNarrow: (narrow: boolean) => void;
  toggle: (panel: PanelName) => void;
  close: (panel: PanelName) => void;
  show: (panel: SidePanelName) => void;
  /** A farm chosen in the list, for the map to go to. A new object each time, so it can be chosen again. */
  focus: { id: string } | null;
  focusFarm: (id: string) => void;
  showMap: () => void;
  /** Asks the map to frame the farms a scenario touches. A new object each time. */
  frameImpact: object | null;
  showImpact: () => void;
  reset: () => void;
  /** The processor picked out on the map and charts, or null. It highlights; it does not filter. */
  iso: number | null;
  toggleIso: (processor: number) => void;
  clearIso: () => void;
  insightsTab: InsightsTab;
  setInsightsTab: (tab: InsightsTab) => void;
}

export const NARROW_QUERY = '(max-width: 899px)';
const startsNarrow = typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches;
const defaultOpen = (narrow: boolean) => ({ filters: !narrow, insights: !narrow, timeline: true });

export const useUiStore = create<UiState>((set) => ({
  narrow: startsNarrow,
  view: 'chain',
  setView: (view) => set({ view }),
  dialog: null,
  openDialog: (dialog) => set({ dialog }),
  closeDialog: () => set({ dialog: null }),
  basemap: DEFAULT_BASEMAP,
  setBasemap: (basemap) => set({ basemap }),
  grouped: true,
  setGrouped: (grouped) => set({ grouped }),
  open: defaultOpen(startsNarrow),
  saved: { filters: true, insights: true },
  setNarrow: (narrow) =>
    set((s) => {
      if (narrow === s.narrow) return s;
      const { filters, insights } = s.open;
      // Narrow screens show side panels as overlays, so start with the map clear.
      if (narrow) return { narrow, saved: { filters, insights }, open: { ...s.open, filters: false, insights: false } };
      return {
        narrow,
        open: { ...s.open, filters: filters || s.saved.filters, insights: insights || s.saved.insights },
      };
    }),
  toggle: (panel) =>
    set((s) => {
      const next = !s.open[panel];
      const open = { ...s.open, [panel]: next };
      // Only one overlay at a time.
      if (next && s.narrow && panel !== 'timeline') open[panel === 'filters' ? 'insights' : 'filters'] = false;
      return { open };
    }),
  close: (panel) => set((s) => ({ open: { ...s.open, [panel]: false } })),
  show: (panel) =>
    set((s) => {
      const open = { ...s.open, [panel]: true };
      if (s.narrow) open[panel === 'filters' ? 'insights' : 'filters'] = false;
      return { open };
    }),
  iso: null,
  toggleIso: (processor) => set((s) => ({ iso: s.iso === processor ? null : processor })),
  clearIso: () => set({ iso: null }),
  insightsTab: 'charts',
  setInsightsTab: (insightsTab) => set({ insightsTab }),
  focus: null,
  // On a phone the list covers the map, so it closes to show the farm.
  focusFarm: (id) => set((s) => ({ focus: { id }, open: s.narrow ? { ...s.open, filters: false, insights: false } : s.open })),
  showMap: () => set((s) => ({ open: { ...s.open, filters: false, insights: false } })),
  frameImpact: null,
  showImpact: () => set((s) => ({ frameImpact: {}, open: { ...s.open, filters: false, insights: false } })),
  reset: () => set((s) => ({ open: defaultOpen(s.narrow) })),
}));
