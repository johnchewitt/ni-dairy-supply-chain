import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { milkSeriesSchema, provenanceSchema } from './schema';
import { annualFigures, formatMonth, formatPpl, latestMonth, monthPoints } from './series';
import { TB_BREAKS, tbClass } from './tb';

const read = (name: string): unknown => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const series = milkSeriesSchema.parse(read('milk_series.json'));
const points = monthPoints(series);
const at = (month: string) => points.find((p) => p.month === month)!;

describe('milk series against the September 2026 release', () => {
  it('covers every month from January 2000', () => {
    expect([points[0]!.month, points.at(-1)!.month, points.length]).toEqual(['2000-01', '2026-09', 321]);
    expect(new Set(points.map((p) => p.month)).size).toBe(321);
  });

  it('gives the published month and year-on-year figures', () => {
    const now = latestMonth(points);
    expect(now.price).toBeCloseTo(37.04, 2);
    expect(now.priceChange).toBeCloseTo(-3.96, 2);
    expect(now.production).toBeCloseTo(196.33, 2);
    expect(now.productionChangePct).toBeCloseTo(-0.83, 2);
    expect(at('2026-04').price).toBeCloseTo(33.7, 2);
  });

  it('gives DAERA\'s yearly prices, and volumes that add up from the months', () => {
    const years = annualFigures(series);
    const year = (y: string) => years.find((a) => a.year === y)!;
    expect(years).toHaveLength(27);
    expect(year('2026').months).toBe(9);
    expect(year('2026').price).toBeCloseTo(34.25, 2);
    expect(year('2026').production).toBeCloseTo(2206.29, 1);
    expect(year('2024').price).toBeCloseTo(41.17, 2);
    expect(year('2025').production).toBeCloseTo(2824.87, 1);
    // A yearly price far from its months would mean the columns had slipped.
    for (const y of years) {
      const months = points.filter((p) => p.month.startsWith(y.year));
      const weighted = months.reduce((s, m) => s + m.price * m.production, 0) / y.production;
      expect(Math.abs(weighted - y.price)).toBeLessThan(0.1);
    }
  });

  it('marks the last 12 prices and the last volume as provisional', () => {
    expect(points.filter((p) => p.priceProvisional).map((p) => p.month)).toHaveLength(12);
    expect(points.filter((p) => p.productionProvisional).map((p) => p.month)).toEqual(['2026-09']);
  });

  it('states how often a move carried on, matching the figures', () => {
    for (const months of [3, 6]) {
      const p = series.price_ppl;
      const pairs = p.map((_, i) => [p[i]! - p[i - months]!, p[i + months]! - p[i]!]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && a !== 0);
      const kept = Math.round((100 * pairs.filter(([a, b]) => a! > 0 === b! > 0).length) / pairs.length);
      expect(series.outlook_note).toContain(`${kept}% of the time`);
    }
  });

  it('refuses a series with a month missing', () => {
    expect(milkSeriesSchema.safeParse({ ...series, price_ppl: series.price_ppl.slice(1) }).success).toBe(false);
  });

  it('formats months and prices', () => {
    expect(formatMonth('2026-09')).toBe('Sep 2026');
    expect(formatPpl(33.7)).toBe('33.70p');
  });
});

describe('TB classes and sources', () => {
  it('puts a rate on a break in the class below', () => {
    expect([7.17, ...TB_BREAKS, 9.01, 14.59].map(tbClass)).toEqual([0, 0, 1, 2, 1, 3]);
  });

  it('every dataset in the app is listed with its kind and source', () => {
    const { datasets } = provenanceSchema.parse(read('provenance.json'));
    expect(datasets.find((d) => d.name === 'Farm records')?.kind).toBe('Synthetic');
    expect(datasets.find((d) => d.name === 'Milk price and production')?.kind).toBe('Published');
  });
});
