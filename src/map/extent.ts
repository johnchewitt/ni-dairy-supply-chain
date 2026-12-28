export const NORTHERN_IRELAND = { xmin: -8.2, ymin: 54.0, xmax: -5.4, ymax: 55.3, spatialReference: { wkid: 4326 } };

/** Smallest box round some farms, never tighter than a few kilometres. Null when there are none. */
export function farmBounds(farms: readonly { lat: number; lon: number }[]) {
  if (!farms.length) return null;
  const box = { xmin: Infinity, ymin: Infinity, xmax: -Infinity, ymax: -Infinity };
  for (const { lat, lon } of farms) {
    box.xmin = Math.min(box.xmin, lon);
    box.ymin = Math.min(box.ymin, lat);
    box.xmax = Math.max(box.xmax, lon);
    box.ymax = Math.max(box.ymax, lat);
  }
  const x = Math.max(0, 0.08 - (box.xmax - box.xmin)) / 2;
  const y = Math.max(0, 0.05 - (box.ymax - box.ymin)) / 2;
  return { xmin: box.xmin - x, ymin: box.ymin - y, xmax: box.xmax + x, ymax: box.ymax + y, spatialReference: { wkid: 4326 } };
}
