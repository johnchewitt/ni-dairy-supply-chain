import { useUiStore } from '../state/uiStore';
import { BASEMAPS, type BasemapId } from './basemaps';

export function BasemapPicker() {
  const basemap = useUiStore((s) => s.basemap);
  const setBasemap = useUiStore((s) => s.setBasemap);
  return (
    <label className="basemap-picker">
      <span>Basemap</span>
      <select value={basemap} onChange={(e) => setBasemap(e.target.value as BasemapId)}>
        {BASEMAPS.map((b) => (
          <option key={b.id} value={b.id}>{b.label}</option>
        ))}
      </select>
    </label>
  );
}
