import type Graphic from '@arcgis/core/Graphic.js';
import PopupTemplate from '@arcgis/core/PopupTemplate.js';
import { formatCount, formatKm, formatLitres, formatPct } from '../data/format';
import type { Processor } from '../data/schema';

/** Builds popup content with textContent, so data values are never read as markup. */
export function farmPopup(processors: readonly Processor[]) {
  return new PopupTemplate({
    title: '{id} (synthetic)',
    outFields: ['*'],
    content: ({ graphic }: { graphic: Graphic }) => {
      const a = graphic.attributes;
      const list = document.createElement('dl');
      // The popup renders inside a shadow root that app.css cannot reach, so the grid is set here.
      list.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0';
      const rows: [string, string][] = [
        ['Processor', processors[a.proc]?.name ?? 'Unknown'],
        ['Collection site', a.plant === 'n/a' ? 'Not applicable' : a.plant],
        ['Council district', a.lgd],
        ['DVO area', a.dvo],
        ['Herd', `${formatCount(a.herd)} cows`],
        ['Milk a year', formatLitres(a.litres)],
        ['Distance to site', formatKm(a.km ?? null)],
        ['DVO TB incidence', formatPct(a.tb)],
      ];
      for (const [term, value] of rows) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dd.style.cssText = 'margin:0;font-weight:600';
        dt.textContent = term;
        dd.textContent = value;
        list.append(dt, dd);
      }
      return list;
    },
  });
}
