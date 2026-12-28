import { formatCount, formatLitres, formatPct, milkBase } from '../../data/format';
import { scenarioName } from '../../scenario/engine';
import { useDataStore } from '../../state/dataStore';
import { useFilterStore } from '../../state/filterStore';
import { useScenarioStore } from '../../state/scenarioStore';
import { isFiltered } from '../../state/selectors';
import { useImpact } from '../../state/useImpact';
import { useUiStore } from '../../state/uiStore';
import { focusSoon } from './focus';

/**
 * Says which scenario the map is showing, wherever the panels are, and gives the way back.
 * It also reads each new result to screen readers, from a region that is always there.
 */
export function ScenarioSummary() {
  const corridors = useDataStore((s) => s.data?.corridors);
  const scenario = useScenarioStore((s) => s.scenario);
  const clear = useScenarioStore((s) => s.clear);
  const filtered = isFiltered(useFilterStore((s) => s.filters));
  const show = useUiStore((s) => s.show);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const impact = useImpact();
  const name = impact && corridors ? scenarioName(scenario, corridors) : '';
  return (
    <>
      {impact && name && (
        <div className="summary summary--risk" data-testid="scenario-summary">
          <p>{name} · {formatPct(impact.pctOfShown)} of {milkBase(filtered)} {impact.kind === 'tb' ? 'is in this area' : 'at risk'}</p>
          <button id="scenario-details" type="button" onClick={() => { setTab('scenario'); show('insights'); focusSoon('tab-scenario'); }}>Details</button>
          <button type="button" onClick={() => { clear(); focusSoon('toggle-scenarios'); }}>Clear scenario</button>
        </div>
      )}
      <p className="visually-hidden" aria-live="polite" aria-atomic="true" data-testid="scenario-announcement">
        {impact && name && `${name}: ${formatLitres(impact.litres)} a year, ${formatPct(impact.pctOfShown)} of ${milkBase(filtered)}, ${formatCount(impact.count)} farms.`}
      </p>
    </>
  );
}
