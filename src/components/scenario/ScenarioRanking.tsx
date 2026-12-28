import { formatLitres, formatPct, milkBase } from '../../data/format';
import type { Dataset } from '../../data/loadFarms';
import type { Scenario, ScenarioKind } from '../../scenario/engine';
import { useScenarioStore } from '../../state/scenarioStore';
import { selectRanking } from '../../state/selectors';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { focusSoon } from './focus';

type Kind = Exclude<ScenarioKind, 'none'>;
const TITLE: Record<Kind, string> = { outage: 'Compare all sites', flood: 'Compare all rivers', tb: 'Compare all vet areas' };

const nameOf = (s: Scenario, data: Dataset) =>
  s.kind === 'outage' ? s.plant! : s.kind === 'flood' ? data.corridors[s.corridor!]! : s.kind === 'tb' ? s.dvo! : '';
const same = (a: Scenario, b: Scenario, data: Dataset) => a.kind === b.kind && nameOf(a, data) === nameOf(b, data);

/** Every choice of this kind, most milk first: which single loss would matter most. */
export function ScenarioRanking({ data, kind, filtered }: { data: Dataset; kind: Kind; filtered: boolean }) {
  const current = useScenarioStore((s) => s.scenario);
  const setScenario = useScenarioStore((s) => s.setScenario);
  const rows = selectRanking(data, useFilteredFarms(), kind);
  const most = rows[0]?.impact.litres || 1;
  const chosen = rows.some((r) => same(r.scenario, current, data));
  const choose = (s: Scenario) => {
    setScenario(s);
    // The list folds away once something is chosen, so focus moves to the picker above.
    focusSoon('scenario-target');
  };
  return (
    <details className="ranking" data-testid="ranking" key={`${kind}-${chosen}`} open={!chosen}>
      <summary>{TITLE[kind]}</summary>
      <p className="charts__note">Milk a year {kind === 'tb' ? 'in each area (not lost)' : 'at risk'}, and its share of {milkBase(filtered)}. All synthetic.</p>
      <ol>
        {rows.map(({ scenario, impact }) => (
          <li key={nameOf(scenario, data)}>
            <button type="button" aria-pressed={same(scenario, current, data)} onClick={() => choose(scenario)}>
              <span>{nameOf(scenario, data)}</span>
              <b>{formatLitres(impact.litres).replace(' litres', '')} · {formatPct(impact.pctOfShown)}</b>
              <i aria-hidden="true" style={{ width: `${(impact.litres / most) * 100}%` }} />
            </button>
          </li>
        ))}
      </ol>
    </details>
  );
}
