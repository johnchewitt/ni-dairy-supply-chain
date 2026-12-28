import { useDataStore } from './dataStore';
import { useFilterStore } from './filterStore';
import { useScenarioStore } from './scenarioStore';
import { selectFilteredFarms, selectImpact } from './selectors';
import { useFilteredFarms } from './useFilteredFarms';

const NONE = [] as const;

/** The one scenario result, shared by the card, panel, summary and map. */
export function useImpact() {
  const all = useDataStore((s) => s.data?.farms ?? NONE);
  const scenario = useScenarioStore((s) => s.scenario);
  return selectImpact(all, useFilteredFarms(), scenario);
}

/** The same result for code outside React, such as map popups. */
export function currentImpact() {
  const all = useDataStore.getState().data?.farms ?? NONE;
  const shown = selectFilteredFarms(all, useFilterStore.getState().filters);
  return selectImpact(all, shown, useScenarioStore.getState().scenario);
}
