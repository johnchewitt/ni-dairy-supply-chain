import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatKm, formatLitres } from './format';
import { loadDataset, parseFarms } from './loadFarms';
import { districtsSchema, processorsSchema } from './schema';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const file = read('farms.json');
const farms = parseFarms(file);
const sum = (pick: (f: (typeof farms)[number]) => number) => farms.reduce((t, f) => t + pick(f), 0);

describe('shipped data', () => {
  it('matches the published calibration totals', () => {
    expect(farms).toHaveLength(3050);
    expect(sum((f) => f.herd)).toBe(330673);
    expect(Math.abs(sum((f) => f.litres) / 2.8e9 - 1)).toBeLessThan(0.005);
  });

  it('has matching processors and district outlines', () => {
    expect(processorsSchema.parse(read('processors.json')).map((p) => p.name)).toEqual(file.processors);
    expect(districtsSchema.parse(read('lgd_simplified.json')).features).toHaveLength(11);
  });

  it('rejects the whole file when one row is malformed', () => {
    const bad = { ...file, rows: [file.rows[0], ['SYN9999', 'north']] };
    expect(() => parseFarms(bad)).toThrow();
  });
});

describe('formatters', () => {
  it('uses UK formats', () => {
    expect(formatLitres(2.8e9)).toBe('2.80bn litres');
    expect(formatLitres(924446)).toBe('924,446 litres');
    expect(formatKm(null)).toBe('Not applicable');
  });
});

describe('load failures', () => {
  afterEach(() => vi.unstubAllGlobals());
  const respond = (fetch: () => Promise<Response>) => {
    vi.stubGlobal('document', { baseURI: 'http://localhost/' });
    vi.stubGlobal('fetch', fetch);
  };

  it('explains a network failure in plain English', async () => {
    respond(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(loadDataset()).rejects.toThrow('could not be downloaded. Check your connection');
  });

  it('gives the status code when the server refuses', async () => {
    respond(() => Promise.resolve(new Response('', { status: 500 })));
    await expect(loadDataset()).rejects.toThrow('HTTP 500');
  });

  it('does not show parser output for a damaged file', async () => {
    respond(() => Promise.resolve(new Response('{"rows": 1}')));
    await expect(loadDataset()).rejects.toThrow('damaged or in an unexpected format');
  });
});
