/**
 * The flat frame the flood corridors are measured in: kilometres, scaled at 54.6°N. The data
 * scripts use the same one, so a band drawn here covers exactly the farms flagged as in it.
 */
const KM_EAST = 111.32 * Math.cos((54.6 * Math.PI) / 180);
const KM_NORTH = 110.57;

export type LatLon = readonly [lat: number, lon: number];

/** Metres east and north. */
export const toPlane = ([lat, lon]: LatLon): [number, number] => [lon * KM_EAST * 1000, lat * KM_NORTH * 1000];
export const fromPlane = (x: number, y: number): LatLon => [y / (KM_NORTH * 1000), x / (KM_EAST * 1000)];

/** Shortest distance from a point to a line made of straight parts. */
export function distanceKm(point: LatLon, line: readonly LatLon[]) {
  const [px, py] = toPlane(point);
  let best = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, ay] = toPlane(line[i - 1]!);
    const [bx, by] = toPlane(line[i]!);
    const dx = bx - ax;
    const dy = by - ay;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy) / 1000);
  }
  return best;
}
