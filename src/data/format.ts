const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatCount = (n: number) => whole.format(n);
export const formatKm = (km: number | null) => (km === null ? 'Not applicable' : `${one.format(km)} km`);
export const formatPct = (n: number) => `${one.format(n)}%`;

/** For the headline cards, whose label already says litres. */
export const formatLitresShort = (litres: number) => formatLitres(litres).replace(' litres', '');

/** A daily average is rough, so large ones are rounded to the nearest thousand litres. */
export const formatLitresDaily = (litres: number) => formatLitres(litres >= 1000 ? Math.round(litres / 1000) * 1000 : litres);

/** What a share is a share of. Without filters "the milk shown" is all of it. */
export const milkBase = (filtered: boolean) => (filtered ? 'milk shown' : 'all milk');

export function formatLitres(litres: number) {
  if (litres >= 1e9) return `${(litres / 1e9).toFixed(2)}bn litres`;
  if (litres >= 1e6) return `${one.format(litres / 1e6)}m litres`;
  return `${whole.format(litres)} litres`;
}
