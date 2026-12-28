import { scenarioName } from '../../scenario/engine';
import { useDataStore } from '../../state/dataStore';
import { useFilterStore } from '../../state/filterStore';
import { useScenarioStore } from '../../state/scenarioStore';
import { isFiltered } from '../../state/selectors';
import { useImpact } from '../../state/useImpact';
import { useUiStore } from '../../state/uiStore';
import { EmptyState, LoadingState } from '../common/States';
import { focusSoon } from './focus';
import { ImpactReadout } from './ImpactReadout';
import { ScenarioPicker } from './ScenarioPicker';
import { ScenarioRanking } from './ScenarioRanking';

/** "What if" part of the supply chain stopped: choose a disruption, read what it touches. */
export function ScenarioPanel() {
  const { status, data } = useDataStore();
  const scenario = useScenarioStore((s) => s.scenario);
  const clear = useScenarioStore((s) => s.clear);
  const filtered = isFiltered(useFilterStore((s) => s.filters));
  const clearFilters = useFilterStore((s) => s.clearAll);
  const narrow = useUiStore((s) => s.narrow);
  const showImpact = useUiStore((s) => s.showImpact);
  const impact = useImpact();

  if (status === 'loading') return <LoadingState label="Loading the scenarios" />;
  if (status === 'error' || !data) return <EmptyState title="No scenarios yet">They work once the farm data has loaded.</EmptyState>;
  return (
    <div className="scenario">
      <p className="suppliers__note">What if part of the supply chain stopped? All farms and supply links are synthetic.</p>
      <ScenarioPicker data={data} />
      {impact && <ImpactReadout impact={impact} data={data} name={scenarioName(scenario, data.corridors)} filtered={filtered} />}
      {impact && impact.count === 0 && (
        <EmptyState title="No farms affected">
          {filtered ? <>None of the farms your filters leave are touched. <button type="button" className="link-button" onClick={clearFilters}>Clear filters</button></> : 'No farm is touched by this.'}
        </EmptyState>
      )}
      {scenario.kind !== 'none' && <ScenarioRanking data={data} kind={scenario.kind} filtered={filtered} />}
      {scenario.kind !== 'none' && (
        <div className="scenario__actions">
          {narrow && impact && <button type="button" onClick={() => { showImpact(); focusSoon('scenario-details'); }}>Show on map</button>}
          <button type="button" onClick={() => { clear(); focusSoon('scenario-outage'); }}>Clear scenario</button>
        </div>
      )}
    </div>
  );
}
