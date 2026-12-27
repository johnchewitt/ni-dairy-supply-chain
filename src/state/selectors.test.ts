import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseFarms } from '../data/loadFarms';
import { useFilterStore } from './filterStore';
import { countByProcessor, filterFarms, listFarms, NO_FILTERS, selectFilteredFarms, selectKpis } from './selectors';

const farms = parseFarms(JSON.parse(readFileSync('public/data/farms.json', 'utf8')));

describe('filters', () => {
  it('returns every farm when nothing is chosen', () => {
    expect(filterFarms(farms, NO_FILTERS)).toBe(farms);
    expect(selectKpis(farms).farms).toBe(3050);
  });

  it('combines filters, and the legend counts add up to the card', () => {
    const shown = filterFarms(farms, { ...NO_FILTERS, processors: new Set([0, 1]), herdBand: 'large', lgds: new Set(['Mid Ulster']) });
    const expected = farms.filter((f) => f.proc < 2 && f.herd >= 100 && f.herd < 200 && f.lgd === 'Mid Ulster');
    expect(shown).toEqual(expected);
    expect(countByProcessor(shown, 7).reduce((a, b) => a + b)).toBe(selectKpis(shown).farms);
  });

  it('puts every farm in exactly one herd band', () => {
    const bands = (['small', 'medium', 'large', 'xlarge'] as const).map((herdBand) => filterFarms(farms, { ...NO_FILTERS, herdBand }).length);
    expect(bands.reduce((a, b) => a + b)).toBe(3050);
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
