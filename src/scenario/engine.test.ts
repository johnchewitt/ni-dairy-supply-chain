import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseFarms, type Farm } from '../data/loadFarms';
import { filterFarms, NO_FILTERS } from '../state/selectors';
import { affected, affectedByFlood, affectedByOutage, affectedByTb, impact, isActive, NO_SCENARIO, rank, riskLabel, scenarioName, type Scenario } from './engine';

const farm = (over: Partial<Farm>): Farm => ({ id: 'SYN0001', lat: 54.6, lon: -6.7, lgd: 'Mid Ulster', dvo: 'Omagh', herd: 100, litres: 1000, proc: 0, plant: 'Omagh', km: 5, tb: 10, flood: 0, ...over });
const herds = [
  farm({ id: 'SYN0001', litres: 100, proc: 0, plant: 'A', dvo: 'Newry', flood: 1 }),
  farm({ id: 'SYN0002', litres: 300, proc: 1, plant: 'B', dvo: 'Omagh', flood: 0, tb: 20 }),
  farm({ id: 'SYN0003', litres: 600, proc: 1, plant: 'A', dvo: 'Omagh', flood: 2, tb: 30 }),
  farm({ id: 'SYN0004', litres: 0, proc: 6, plant: 'n/a', km: null, dvo: 'Omagh' }),
];
const ids = (farms: readonly Farm[]) => farms.map((f) => f.id.slice(-1)).join('');

describe('who a disruption touches', () => {
  it('picks farms by site, corridor or vet area', () => {
    expect(ids(affectedByOutage(herds, 'A'))).toBe('13');
    expect(ids(affectedByFlood(herds, 2))).toBe('3');
    expect(ids(affectedByTb(herds, 'Omagh'))).toBe('234');
  });

  it('never counts a farm with no site, or the "no corridor" corridor', () => {
    expect(affectedByOutage(herds, 'n/a')).toEqual([]);
    expect(affectedByFlood(herds, 0)).toEqual([]);
  });

  it('affects nothing until a target is chosen', () => {
    const waiting: Scenario[] = [NO_SCENARIO, { kind: 'outage', plant: null }, { kind: 'flood', corridor: null }, { kind: 'tb', dvo: null }];
    for (const s of waiting) {
      expect(isActive(s)).toBe(false);
      expect(affected(herds, s)).toEqual([]);
      expect(impact(herds, s, 1000)).toBeNull();
    }
  });
});

describe('impact', () => {
  it('adds up farms, cows and litres, and shares them two ways', () => {
    const result = impact(herds, { kind: 'outage', plant: 'A' }, 2000)!;
    expect(result).toMatchObject({ kind: 'outage', count: 2, cows: 200, litres: 700, litresPerDay: 700 / 365, pctOfShown: 70, pctOfAll: 35, expectedBreakdowns: null });
    expect(result.byProcessor).toEqual([
      { index: 1, farms: 1, litres: 600, pctOfProcessor: (600 / 900) * 100 },
      { index: 0, farms: 1, litres: 100, pctOfProcessor: 100 },
    ]);
  });

  it('expects TB breakdowns at each farm’s area rate, for a TB area only', () => {
    expect(impact(herds, { kind: 'tb', dvo: 'Omagh' }, 1000)!.expectedBreakdowns).toBeCloseTo(0.6);
    expect(impact(herds, { kind: 'flood', corridor: 1 }, 1000)!.expectedBreakdowns).toBeNull();
  });

  it('gives zeros, not errors, for no farms or no milk', () => {
    expect(impact([], { kind: 'outage', plant: 'A' }, 0)).toMatchObject({ count: 0, litres: 0, pctOfShown: 0, pctOfAll: 0, byProcessor: [] });
    expect(impact([herds[3]!], { kind: 'tb', dvo: 'Omagh' }, 10)!.byProcessor[0]!.pctOfProcessor).toBe(0);
  });

  it('puts processors with equal milk in list order', () => {
    const pair = [farm({ proc: 3 }), farm({ proc: 2 })];
    expect(impact(pair, { kind: 'outage', plant: 'Omagh' }, 2000)!.byProcessor.map((r) => r.index)).toEqual([2, 3]);
  });

  it('counts only the farms the filters leave', () => {
    const shown = filterFarms(herds, { ...NO_FILTERS, processors: new Set([1]) });
    expect(impact(shown, { kind: 'outage', plant: 'A' }, 1000)).toMatchObject({ count: 1, litres: 600, pctOfAll: 60 });
    expect(impact(shown, { kind: 'outage', plant: 'A' }, 1000)!.pctOfShown).toBeCloseTo((600 / 900) * 100);
  });
});

describe('ranking', () => {
  it('orders every choice by milk, with the same figures as choosing it', () => {
    const choices: Scenario[] = ['B', 'A'].map((plant) => ({ kind: 'outage', plant }));
    const ranked = rank(herds, choices, 2000);
    expect(ranked.map((r) => r.scenario)).toEqual([choices[1], choices[0]]);
    expect(ranked[0]!.impact).toEqual(impact(herds, choices[1]!, 2000));
  });

  it('keeps the given order for equal milk and leaves out a choice not yet made', () => {
    const none: Scenario[] = [{ kind: 'flood', corridor: 8 }, NO_SCENARIO, { kind: 'flood', corridor: 9 }];
    expect(rank(herds, none, 2000).map((r) => r.scenario)).toEqual([none[0], none[2]]);
  });
});

describe('words', () => {
  it('names each scenario, and nothing until a target is chosen', () => {
    expect(scenarioName({ kind: 'outage', plant: 'Omagh' }, [])).toBe('Omagh site closed');
    expect(scenarioName({ kind: 'flood', corridor: 1 }, ['', 'Lower Bann'])).toBe('Flood: Lower Bann');
    expect(scenarioName({ kind: 'flood', corridor: 9 }, [''])).toBe('Flood: unknown corridor');
    expect(scenarioName({ kind: 'tb', dvo: 'Newry' }, [])).toBe('TB: Newry vet area');
    for (const s of [NO_SCENARIO, { kind: 'outage', plant: null }, { kind: 'flood', corridor: null }, { kind: 'tb', dvo: null }] as Scenario[]) expect(scenarioName(s, [])).toBe('');
    expect([riskLabel('tb'), riskLabel('flood')]).toEqual(['In TB area', 'At risk']);
  });
});

describe('the shipped farms', () => {
  const farms = parseFarms(JSON.parse(readFileSync('public/data/farms.json', 'utf8')));
  const rows = readFileSync('data-src/ni_dairy_synthetic_farms.csv', 'utf8').trim().split('\n').slice(1);

  it('matches the CSV for one site closure, to the litre', () => {
    // The site name holds a comma, so the CSV quotes it.
    const hit = rows.filter((r) => r.includes(',"Pennybridge, Ballymena",'));
    const litres = hit.reduce((a, r) => a + Number(r.split(',')[6]), 0);
    expect(impact(farms, { kind: 'outage', plant: 'Pennybridge, Ballymena' }, 2.8e9)).toMatchObject({ count: hit.length, litres });
  });

  it('gives every farm with a site to exactly one site', () => {
    const sites = [...new Set(farms.map((f) => f.plant))].filter((p) => p !== 'n/a');
    const counted = sites.reduce((a, p) => a + affectedByOutage(farms, p).length, 0);
    expect(counted).toBe(farms.filter((f) => f.km !== null).length);
  });
});
