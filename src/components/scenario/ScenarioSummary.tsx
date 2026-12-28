import { formatPct } from '../../data/format';
import { scenarioName } from '../../scenario/engine';
import { useDataStore } from '../../state/dataStore';
import { useScenarioStore } from '../../state/scenarioStore';
import { useImpact } from '../../state/useImpact';
import { useUiStore } from '../../state/uiStore';

/** Says which scenario the map is showing, wherever the panels are, and gives the way back. */
export function ScenarioSummary() {
  const corridors = useDataStore((s) => s.data?.corridors);
  const scenario = useScenarioStore((s) => s.scenario);
  const clear = useScenarioStore((s) => s.clear);
  const show = useUiStore((s) => s.show);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const impact = useImpact();
  if (!impact || !corridors) return null;
  return (
    <div className="summary summary--risk" data-testid="scenario-summary">
      <p>{scenarioName(scenario, corridors)} · {formatPct(impact.pctOfShown)} of milk shown {impact.kind === 'tb' ? 'is in this area' : 'at risk'}</p>
      <button type="button" onClick={() => { setTab('scenario'); show('insights'); }}>Details</button>
      <button type="button" onClick={clear}>Clear scenario</button>
    </div>
  );
}
