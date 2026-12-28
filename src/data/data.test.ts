import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatKm, formatLitres, formatLitresDaily, milkBase } from './format';
import { loadDataset, parseFarms } from './loadFarms';
import { assumptionsSchema } from './schema';
import { districtsSchema, processorsSchema } from './schema';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const file = read('farms.json');
const farms = parseFarms(file);
const sum = (pick: (f: (typeof farms)[number]) => number) => farms.reduce((t, f) => t + pick(f), 0);

describe('shipped data', () => {
  it('matches the published calibration totals', () => {
    expect(farms).toHaveLength(3048);
    expect(sum((f) => f.herd)).toBe(331835);
    expect(Math.abs(sum((f) => f.litres) / 2.8e9 - 1)).toBeLessThan(0.005);
  });

  it('has the census number of farms and cows in every herd-size group and district', () => {
    const census = JSON.parse(readFileSync('data-src/census_2026.json', 'utf8')) as {
      herd_bands: { min: number; max: number | null; farms: number; cows: number }[];
      dairy_cows_by_district: Record<string, number>;
    };
    const bands = census.herd_bands.map(({ min, max }) => {
      const inBand = farms.filter((f) => f.herd >= min && f.herd <= (max ?? Infinity));
      return { min, max, farms: inBand.length, cows: inBand.reduce((t, f) => t + f.herd, 0) };
    });
    expect(bands).toEqual(census.herd_bands);
    const districts: Record<string, number> = {};
    for (const f of farms) districts[f.lgd] = (districts[f.lgd] ?? 0) + f.herd;
    expect(districts).toEqual(census.dairy_cows_by_district);
  });

  it('keeps each processor close to its stated share of milk', () => {
    const litres = sum((f) => f.litres);
    const gaps = processorsSchema.parse(read('processors.json')).map((p, i) => Math.abs(sum((f) => (f.proc === i ? f.litres : 0)) / litres - p.share));
    expect(Math.max(...gaps)).toBeLessThan(0.0025);
  });

  it('gives each farm the nearest site of its processor, and the distance to it', () => {
    const processors = processorsSchema.parse(read('processors.json'));
    const km = (f: { lat: number; lon: number }, s: { lat: number; lon: number }) => {
      const rad = Math.PI / 180;
      const a = Math.sin(((s.lat - f.lat) * rad) / 2) ** 2 + Math.cos(f.lat * rad) * Math.cos(s.lat * rad) * Math.sin(((s.lon - f.lon) * rad) / 2) ** 2;
      return 2 * 6371 * Math.asin(Math.sqrt(a));
    };
    const wrong = farms.filter((f) => {
      const [nearest] = [...processors[f.proc]!.sites].sort((a, b) => km(f, a) - km(f, b));
      if (!nearest) return f.km !== null;
      return f.plant !== nearest.name || Math.abs(km(f, nearest) - f.km!) > 0.051;
    });
    expect(wrong.map((f) => f.id)).toEqual([]);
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
  it('rounds a daily average, and names what a share is of', () => {
    expect([formatLitresDaily(229_903), formatLitresDaily(1_605_872), formatLitresDaily(412.4)]).toEqual(['230,000 litres', '1.6m litres', '412 litres']);
    expect([milkBase(false), milkBase(true)]).toEqual(['all milk', 'milk shown']);
  });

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
    expect(Object.values(tb).map((v) => v.status)).toEqual(Array(10).fill('cited'));
  });
});
