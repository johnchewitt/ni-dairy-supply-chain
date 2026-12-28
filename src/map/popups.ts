import type Graphic from '@arcgis/core/Graphic.js';
import PopupTemplate from '@arcgis/core/PopupTemplate.js';
import { formatCount, formatKm, formatLitres, formatPct } from '../data/format';
import type { Assumptions, Processor } from '../data/schema';
import { riskLabel } from '../scenario/engine';
import { currentImpact } from '../state/useImpact';

/** A two-column list built with textContent, so data values are never read as markup. */
function details(rows: readonly [string, string][]) {
  const list = document.createElement('dl');
  // The popup renders inside a shadow root that app.css cannot reach, so the grid is set here.
  list.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0';
  for (const [term, value] of rows) {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dd.style.cssText = 'margin:0;font-weight:600';
    dt.textContent = term;
    dd.textContent = value;
    list.append(dt, dd);
  }
  return list;
}

/** Summary of a group of farms: totals, then how many supply each processor. */
export function clusterPopup(processors: readonly Processor[]) {
  return new PopupTemplate({
    title: ({ graphic }: { graphic: Graphic }) => {
      const n = Number(graphic.attributes.farm_total);
      return `${formatCount(n)} ${n === 1 ? 'farm' : 'farms'} (synthetic)`;
    },
    outFields: ['*'],
    content: ({ graphic }: { graphic: Graphic }) => {
      const a = graphic.attributes;
      const byProcessor = processors
        .map((p, i): [string, number] => [p.name, Number(a[`proc_${i}`] ?? 0)])
        .filter(([, n]) => n > 0)
        .sort((x, y) => y[1] - x[1])
        .map(([name, n]): [string, string] => [name, `${formatCount(n)} ${n === 1 ? 'farm' : 'farms'}`]);
      return details([['Herd', `${formatCount(a.herd_total)} cows`], ['Milk a year', formatLitres(a.litres_total)], ...byProcessor]);
    },
  });
}

/** A farm's place in the scenario that is on, if one is. */
function scenarioRows(id: string): [string, string][] {
  const impact = currentImpact();
  if (!impact) return [];
  const hit = impact.farms.some((f) => f.id === id);
  return [['Scenario', hit ? `${riskLabel(impact.kind)}, with ${formatCount(impact.count - 1)} other ${impact.count === 2 ? 'farm' : 'farms'}` : 'Not affected']];
}

/** What closing a collection site touches, when that is the scenario; otherwise a note on what the marker is. */
export function sitePopup(site: string, processor: string) {
  return new PopupTemplate({
    title: '{site}',
    outFields: ['*'],
    content: () => {
      const impact = currentImpact();
      const closed = impact?.kind === 'outage' && impact.farms[0]?.plant === site;
      const rows: [string, string][] = [['Processor', processor], ['Location', 'Approximate']];
      if (closed) rows.push(['At risk (synthetic)', `${formatLitres(impact.litres)} from ${formatCount(impact.count)} farms`]);
      return details(rows);
    },
  });
}

/** Says whether a TB rate is a published figure or our own stand-in for one. */
export function tbFigure(pct: number, dvo: string, { tb_incidence_by_dvo }: Assumptions) {
  return `${formatPct(pct)} (${tb_incidence_by_dvo[dvo]?.status === 'cited' ? 'published figure' : 'our estimate, not published'})`;
}

export function farmPopup(processors: readonly Processor[], assumptions: Assumptions) {
  return new PopupTemplate({
    title: '{id} (synthetic)',
    outFields: ['*'],
    content: ({ graphic }: { graphic: Graphic }) => {
      const a = graphic.attributes;
      return details([
        ...scenarioRows(String(a.id)),
        ['Processor', processors[a.proc]?.name ?? 'Unknown'],
        ['Collection site', a.plant === 'n/a' ? 'Not applicable' : a.plant],
        ['Council district', a.lgd],
        ['DVO area', a.dvo],
        ['Herd', `${formatCount(a.herd)} cows`],
        ['Milk a year', formatLitres(a.litres)],
        ['Distance to site', formatKm(a.km ?? null)],
        ['DVO TB incidence', tbFigure(a.tb, a.dvo, assumptions)],
      ]);
    },
  });
}
