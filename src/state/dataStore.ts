import { create } from 'zustand';
import { loadDataset, type Dataset } from '../data/loadFarms';

interface DataState {
  status: 'loading' | 'ready' | 'error';
  data: Dataset | null;
  error: string;
  load: () => Promise<void>;
}

export const useDataStore = create<DataState>((set) => ({
  status: 'loading',
  data: null,
  error: '',
  load: async () => {
    set({ status: 'loading', error: '' });
    try {
      set({ status: 'ready', data: await loadDataset() });
    } catch (cause) {
      set({ status: 'error', data: null, error: cause instanceof Error ? cause.message.slice(0, 200) : 'Unknown error' });
    }
  },
}));
