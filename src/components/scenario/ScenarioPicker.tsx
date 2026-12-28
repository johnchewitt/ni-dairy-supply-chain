import { useMemo } from 'react';
import { formatPct } from '../../data/format';
import type { Dataset } from '../../data/loadFarms';
import type { ScenarioKind } from '../../scenario/engine';
import { useScenarioStore } from '../../state/scenarioStore';
import { distinct } from '../../state/selectors';

const KINDS: readonly { id: Exclude<ScenarioKind, 'none'>; label: string }[] = [
  { id: 'outage', label: 'Site closed' },
  { id: 'flood', label: 'Flood' },
  { id: 'tb', label: 'TB area' },
];
const EMPTY = { outage: { kind: 'outage', plant: null }, flood: { kind: 'flood', corridor: null }, tb: { kind: 'tb', dvo: null } } as const;

/** Which kind of disruption, then where. */
export function ScenarioPicker({ data }: { data: Dataset }) {
  const scenario = useScenarioStore((s) => s.scenario);
  const setScenario = useScenarioStore((s) => s.setScenario);
  const dvos = useMemo(() => distinct(data.farms, 'dvo'), [data]);
  return (
    <div className="scenario__picker">
      <div className="tabs" role="group" aria-label="Kind of scenario">
        {KINDS.map((k) => (
          <button key={k.id} id={`scenario-${k.id}`} type="button" aria-pressed={scenario.kind === k.id} onClick={() => scenario.kind !== k.id && setScenario(EMPTY[k.id])}>{k.label}</button>
        ))}
      </div>
      {scenario.kind === 'outage' && (
        <label className="field">
          Collection site
          <select id="scenario-target" value={scenario.plant ?? ''} onChange={(e) => setScenario({ kind: 'outage', plant: e.target.value || null })}>
            <option value="">Choose a site…</option>
            {data.processors.filter((p) => p.sites.length).map((p) => (
              <optgroup key={p.name} label={p.name}>
                {p.sites.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {scenario.kind === 'flood' && (
        <label className="field">
          Flood corridor
          <select id="scenario-target" value={scenario.corridor ?? ''} onChange={(e) => setScenario({ kind: 'flood', corridor: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Choose a river…</option>
            {data.corridors.map((name, i) => (i ? <option key={name} value={i}>{name}</option> : null))}
          </select>
        </label>
      )}
      {scenario.kind === 'tb' && (
        <label className="field">
          Vet area (DVO)
          <select id="scenario-target" value={scenario.dvo ?? ''} onChange={(e) => setScenario({ kind: 'tb', dvo: e.target.value || null })}>
            <option value="">Choose an area…</option>
            {dvos.map((d) => {
              const rate = data.assumptions.tb_incidence_by_dvo[d];
              return <option key={d} value={d}>{rate ? `${d} (${formatPct(rate.pct)} TB incidence)` : d}</option>;
            })}
          </select>
        </label>
      )}
    </div>
  );
}
