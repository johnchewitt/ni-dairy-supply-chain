const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatCount = (n: number) => whole.format(n);
export const formatKm = (km: number | null) => (km === null ? 'Not applicable' : `${one.format(km)} km`);
export const formatPct = (n: number) => `${one.format(n)}%`;

/** For the headline cards, whose label already says litres. */
export const formatLitresShort = (litres: number) => formatLitres(litres).replace(' litres', '');

export function formatLitres(litres: number) {
  if (litres >= 1e9) return `${(litres / 1e9).toFixed(2)}bn litres`;
  if (litres >= 1e6) return `${one.format(litres / 1e6)}m litres`;
  return `${whole.format(litres)} litres`;
}
