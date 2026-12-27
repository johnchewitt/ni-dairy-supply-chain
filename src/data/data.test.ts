import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatKm, formatLitres } from './format';
import { loadDataset, parseFarms } from './loadFarms';
import { assumptionsSchema } from './schema';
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

/** Even-odd ray cast: true when the point is inside the ring. */
function inside(ring: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

describe('farm locations', () => {
  it('keeps every farm on dry land, out of the sea and the large loughs', () => {
    const { land, lakes } = JSON.parse(readFileSync('data-src/water_ni.json', 'utf8')) as Record<'land' | 'lakes', [number, number][][]>;
    const wet = farms.filter((f) => !land.some((r) => inside(r, f.lon, f.lat)) || lakes.some((r) => inside(r, f.lon, f.lat)));
    expect(wet.map((f) => f.id)).toEqual([]);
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

describe('TB figures', () => {
  it('give every farm the rate declared for its DVO area, and say whether it is published', () => {
    const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8')) as unknown;
    const { tb_incidence_by_dvo: tb } = assumptionsSchema.parse(read('assumptions.json'));
    expect(parseFarms(read('farms.json')).filter((f) => tb[f.dvo]?.pct !== f.tb)).toEqual([]);
    expect(Object.keys(tb).filter((dvo) => tb[dvo]!.status === 'cited').sort()).toEqual(['Coleraine', 'Newtownards']);
  });
});
