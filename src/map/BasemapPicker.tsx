import { isActive } from '../scenario/engine';
import { useScenarioStore } from '../state/scenarioStore';
import { useUiStore } from '../state/uiStore';
import { BASEMAPS, type BasemapId } from './basemaps';

/** The map settings bar: which basemap, and whether to group nearby farms. */
export function BasemapPicker() {
  const basemap = useUiStore((s) => s.basemap);
  const setBasemap = useUiStore((s) => s.setBasemap);
  const grouped = useUiStore((s) => s.grouped);
  const setGrouped = useUiStore((s) => s.setGrouped);
  const scenarioOn = useScenarioStore((s) => isActive(s.scenario));
  const tbView = useUiStore((s) => s.view === 'tb');
  const single = scenarioOn ? 'Farms are shown singly while a scenario is on' : tbView ? 'Farms are shown singly in the TB risk view' : undefined;
  return (
    <div className="basemap-picker">
      <label>
        <span>Basemap</span>
        <select value={basemap} onChange={(e) => setBasemap(e.target.value as BasemapId)}>
          {BASEMAPS.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </label>
      <label className="group-toggle" title={single}>
        <input type="checkbox" checked={grouped && !single} disabled={single !== undefined} onChange={(e) => setGrouped(e.target.checked)} />
        Group farms
      </label>
    </div>
  );
}
