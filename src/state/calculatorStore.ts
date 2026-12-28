import { create } from 'zustand';

/** What has been typed into the price calculator. Held in memory only: never saved or sent. */
interface CalculatorState {
  cows: string;
  /** Null until typed over, so that the figure from the data shows. */
  litresPerCow: string | null;
  price: string | null;
  amount: string;
  falls: boolean;
  set: (change: Partial<Pick<CalculatorState, 'cows' | 'litresPerCow' | 'price' | 'amount' | 'falls'>>) => void;
}

export const useCalculatorStore = create<CalculatorState>((set) => ({
  cows: '',
  litresPerCow: null,
  price: null,
  amount: '1',
  falls: true,
  set: (change) => set(change),
}));
