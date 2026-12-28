import { describe, expect, it } from 'vitest';
import { farmBounds } from './extent';

describe('farmBounds', () => {
  it('is null when no farm is affected', () => expect(farmBounds([])).toBeNull());
  it('encloses the farms', () => {
    expect(farmBounds([{ lat: 54.2, lon: -7.5 }, { lat: 54.9, lon: -6.0 }])).toMatchObject({ xmin: -7.5, ymin: 54.2, xmax: -6.0, ymax: 54.9 });
  });
  it('keeps a single farm from zooming to nothing', () => {
    const box = farmBounds([{ lat: 54.5, lon: -6.5 }])!;
    expect(box.xmax - box.xmin).toBeCloseTo(0.08);
    expect(box.ymax - box.ymin).toBeCloseTo(0.05);
  });
});
