import type { MilkSeries } from './schema';

export interface MonthPoint { month: string; price: number; production: number; priceProvisional: boolean; productionProvisional: boolean }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-09" as "Sep 2026". */
export const formatMonth = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
export const formatPpl = (price: number) => `${price.toFixed(2)}p`;

export function monthPoints(series: MilkSeries): MonthPoint[] {
  const year = Number(series.from.slice(0, 4));
  const first = Number(series.from.slice(5)) - 1;
  const count = series.price_ppl.length;
  return series.price_ppl.map((price, i) => ({
    month: `${year + Math.floor((first + i) / 12)}-${String(((first + i) % 12) + 1).padStart(2, '0')}`,
    price,
    production: series.production_m_litres[i]!,
    priceProvisional: i >= count - series.price_provisional_months,
    productionProvisional: i >= count - series.production_provisional_months,
  }));
}

/** The latest month, set against the same month a year before: months differ in length and season. */
export function latestMonth(points: readonly MonthPoint[]) {
  const now = points[points.length - 1]!;
  const then = points[points.length - 13]!;
  return { ...now, priceChange: now.price - then.price, productionChangePct: (now.production / then.production - 1) * 100 };
}

/** Each year's volume, from its months, with DAERA's published average price for that year. */
export function annualFigures(series: MilkSeries) {
  const points = monthPoints(series);
  const first = Number(series.from.slice(0, 4));
  return series.annual_price_ppl.map((price, i) => {
    const year = String(first + i);
    const months = points.filter((p) => p.month.startsWith(year));
    return { year, months: months.length, price, production: months.reduce((sum, m) => sum + m.production, 0) };
  });
}
