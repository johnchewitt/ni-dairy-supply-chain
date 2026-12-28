import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseFarms } from '../data/loadFarms';
import { assumptionsSchema } from '../data/schema';
import { distanceKm, fromPlane, toPlane, type LatLon } from './corridor';

const json = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8')) as Record<string, unknown>;

describe('corridor distances', () => {
  const line: LatLon[] = [[54.6, -7.0], [54.6, -6.0]];

  it('measures to the nearest part of the line, or its end', () => {
    expect(distanceKm([54.6, -6.5], line)).toBeCloseTo(0);
    expect(distanceKm([54.7, -6.5], line)).toBeCloseTo(11.057);
    expect(distanceKm([54.7, -7.0], line)).toBeCloseTo(11.057);
    expect(distanceKm([54.6, -5.9], [...line, [54.6, -6.0]])).toBeCloseTo(6.45, 1);
  });

  it('goes to the flat frame and back', () => {
    const [lat, lon] = fromPlane(...toPlane([54.5, -6.25]));
    expect([lat, lon]).toEqual([expect.closeTo(54.5, 9), expect.closeTo(-6.25, 9)]);
  });
});

describe('the shipped flood flags', () => {
  const file = json('farms.json');
  const farms = parseFarms(file);
  const names = file.floods as string[];
  const { flood_lines, flood_buffer_km } = assumptionsSchema.parse(json('assumptions.json'));

  it('flags every farm, and only those, within the buffer of a corridor line', () => {
    expect(Object.keys(flood_lines)).toEqual(names.slice(1));
    const wrong = farms.filter((farm) => {
      const first = names.findIndex((name, i) => i > 0 && distanceKm([farm.lat, farm.lon], flood_lines[name]!) <= flood_buffer_km);
      return farm.flood !== Math.max(first, 0);
    });
    expect(wrong.map((f) => f.id)).toEqual([]);
  });
});
