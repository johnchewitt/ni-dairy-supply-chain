import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseFarms } from '../data/loadFarms';
import { countByProcessor, filterFarms, herdHistogram, herdStats, isolatedFarms, processorShares, listFarms, NO_FILTERS, selectFilteredFarms, selectKpis, scenarioChoices, selectRanking } from './selectors';
import { useFilterStore } from './filterStore';

const farms = parseFarms(JSON.parse(readFileSync('public/data/farms.json', 'utf8')));

describe('filters', () => {
  it('returns every farm when nothing is chosen', () => {
    expect(filterFarms(farms, NO_FILTERS)).toBe(farms);
    expect(selectKpis(farms).farms).toBe(3048);
  });

  it('combines filters, and the legend counts add up to the card', () => {
    const shown = filterFarms(farms, { ...NO_FILTERS, processors: new Set([0, 1]), herdBand: 'large', lgds: new Set(['Mid Ulster']) });
    const expected = farms.filter((f) => f.proc < 2 && f.herd >= 100 && f.herd < 200 && f.lgd === 'Mid Ulster');
    expect(shown).toEqual(expected);
    expect(countByProcessor(shown, 7).reduce((a, b) => a + b)).toBe(selectKpis(shown).farms);
  });

  it('puts every farm in exactly one herd band', () => {
    const bands = (['small', 'medium', 'large', 'xlarge'] as const).map((herdBand) => filterFarms(farms, { ...NO_FILTERS, herdBand }).length);
    expect(bands.reduce((a, b) => a + b)).toBe(3048);
  });

  it('shares one result until the filters change', () => {
    const filters = { ...NO_FILTERS, plant: 'Omagh' };
    expect(selectFilteredFarms(farms, filters)).toBe(selectFilteredFarms(farms, filters));
  });

  it('replaces processors with a site and the other way round', () => {
    const store = useFilterStore.getState;
    store().toggleProcessor(1);
    store().setPlant('Omagh');
    expect(store().filters.processors.size).toBe(0);
    store().toggleProcessor(1);
    expect(store().filters.plant).toBeNull();
    store().clearAll();
    expect(store().filters).toBe(NO_FILTERS);
  });

  it('searches and sorts the list, with no-distance farms last', () => {
    const [largest] = listFarms(farms, '', 'herd');
    expect(largest!.herd).toBe(Math.max(...farms.map((f) => f.herd)));
    expect(listFarms(farms, '', 'km').at(-1)!.km).toBeNull();
    expect(listFarms(farms, ' syn0007 ', 'id').map((f) => f.id)).toEqual(['SYN0007']);
  });
});

describe('chart figures', () => {
  it('gives each processor its part of the milk, largest first, adding to 100%', () => {
    const shares = processorShares(farms, 7);
    expect(shares.reduce((a, s) => a + s.pct, 0)).toBeCloseTo(100);
    expect(shares.map((s) => s.litres)).toEqual(shares.map((s) => s.litres).sort((a, b) => b - a));
    const dale = farms.filter((f) => f.proc === 1);
    expect(shares.find((s) => s.index === 1)).toMatchObject({ farms: dale.length, litres: dale.reduce((a, f) => a + f.litres, 0) });
    expect(processorShares([], 7)).toEqual([]);
  });

  it('counts every herd in exactly one step, with the edges in the right place', () => {
    const bins = herdHistogram(farms);
    expect(bins.reduce((a, b) => a + b.farms, 0)).toBe(farms.length);
    const at = (herd: number) => herdHistogram([{ ...farms[0]!, herd }]).find((b) => b.farms === 1)!.label;
    expect([1, 24, 25, 49, 50, 74, 75, 299, 300, 1190].map(at)).toEqual(['1–24', '1–24', '25–49', '25–49', '50–74', '50–74', '75–99', '275–299', '300+', '300+']);
  });

  it('narrows to the highlighted processor without touching the list otherwise', () => {
    expect(isolatedFarms(farms, null)).toBe(farms);
    expect(isolatedFarms(farms, 2).every((f) => f.proc === 2)).toBe(true);
  });
});

describe('showing only one processor', () => {
  it('replaces the processor and site choice and keeps the other filters', () => {
    useFilterStore.setState({ filters: { ...NO_FILTERS, processors: new Set([0, 2]), plant: 'Omagh', lgds: new Set(['Mid Ulster']) } });
    useFilterStore.getState().onlyProcessor(1);
    const { filters } = useFilterStore.getState();
    expect([...filters.processors]).toEqual([1]);
    expect(filters.plant).toBeNull();
    expect([...filters.lgds]).toEqual(['Mid Ulster']);
    useFilterStore.getState().clearAll();
  });
});

describe('herd statistics', () => {
  it('gives the median and mean', () => {
    const herds = (values: number[]) => values.map((herd) => ({ ...farms[0]!, herd }));
    expect(herdStats(herds([30, 40, 200]))).toEqual({ median: 40, mean: 90 });
    expect(herdStats(herds([30, 40, 60, 200])).median).toBe(50);
    expect(herdStats([])).toEqual({ median: 0, mean: 0 });
  });

  it('matches the figures shipped with the dataset', () => {
    expect(herdStats(farms).median).toBe(84);
  });
});

describe('scenario choices', () => {
  const data = {
    farms,
    corridors: (JSON.parse(readFileSync('public/data/farms.json', 'utf8')) as { floods: string[] }).floods,
    processors: JSON.parse(readFileSync('public/data/processors.json', 'utf8')),
  } as unknown as Parameters<typeof selectRanking>[0];

  it('lists every site, river and vet area', () => {
    expect([scenarioChoices(data, 'outage').length, scenarioChoices(data, 'flood').length, scenarioChoices(data, 'tb').length]).toEqual([8, 3, 10]);
  });

  it('ranks them by milk, and keeps one answer until something changes', () => {
    const ranked = selectRanking(data, farms, 'outage');
    expect(ranked[0]!.scenario).toEqual({ kind: 'outage', plant: 'Newtownards' });
    const litres = ranked.map((r) => r.impact.litres);
    expect(litres).toEqual([...litres].sort((a, b) => b - a));
    // Every farm with a site is in exactly one of them.
    expect(ranked.reduce((a, r) => a + r.impact.count, 0)).toBe(farms.filter((f) => f.km !== null).length);
    expect(selectRanking(data, farms, 'outage')).toBe(ranked);
    expect(selectRanking(data, farms.slice(0, 5), 'outage')).not.toBe(ranked);
  });
});
