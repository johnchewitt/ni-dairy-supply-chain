import { create } from 'zustand';
import { NO_SCENARIO, type Scenario } from '../scenario/engine';

interface ScenarioState {
  scenario: Scenario;
  setScenario: (scenario: Scenario) => void;
  clear: () => void;
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  scenario: NO_SCENARIO,
  setScenario: (scenario) => set({ scenario }),
  clear: () => set({ scenario: NO_SCENARIO }),
}));
