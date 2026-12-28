/** What a change in the milk price does to a herd's yearly milk income. Income only: no costs are taken off. */
export interface CalculatorInput { cows: string; litresPerCow: string; price: string; amount: string; falls: boolean }
export type CalculatorField = 'cows' | 'litresPerCow' | 'price' | 'amount';

export interface PriceImpact {
  litres: number;
  price: number;
  newPrice: number;
  /** Pounds a year. */
  before: number;
  after: number;
  /** Signed: below zero is a loss. */
  yearly: number;
  monthly: number;
  percent: number;
}

/** A plain number as typed, commas allowed. Anything else is null. */
export function parseAmount(text: string): number | null {
  const plain = text.replace(/[,\s]/g, '');
  return /^(\d+(\.\d*)?|\.\d+)$/.test(plain) ? Number(plain) : null;
}

const RULES: Record<CalculatorField, { min: number; max: number; whole?: boolean; message: string }> = {
  cows: { min: 1, max: 10_000, whole: true, message: 'Enter a whole number of cows, from 1 to 10,000.' },
  litresPerCow: { min: 1_000, max: 15_000, message: 'Enter litres from 1,000 to 15,000.' },
  price: { min: 1, max: 100, message: 'Enter a price from 1p to 100p.' },
  amount: { min: 0, max: 100, message: 'Enter a change from 0p to 100p.' },
};

/** Problems with what was typed, and the answer once there are none. An empty number of cows is not a problem. */
export function calculate(input: CalculatorInput) {
  const errors: Partial<Record<CalculatorField, string>> = {};
  const values: Partial<Record<CalculatorField, number>> = {};
  for (const field of Object.keys(RULES) as CalculatorField[]) {
    const { min, max, whole, message } = RULES[field];
    const value = parseAmount(input[field]);
    if (value !== null && value >= min && value <= max && (!whole || Number.isInteger(value))) values[field] = value;
    else if (field !== 'cows' || input.cows.trim() !== '') errors[field] = message;
  }
  const { cows, litresPerCow, price, amount } = values;
  if (input.falls && price !== undefined && amount !== undefined && amount >= price) {
    errors.amount = 'A fall must be smaller than the price.';
  }
  if (cows === undefined || litresPerCow === undefined || price === undefined || amount === undefined || errors.amount) {
    return { errors, impact: null };
  }
  const litres = cows * litresPerCow;
  const signed = input.falls ? -amount : amount;
  const yearly = (litres * signed) / 100;
  const before = (litres * price) / 100;
  const impact: PriceImpact = {
    litres, price, newPrice: price + signed, before, after: before + yearly, yearly, monthly: yearly / 12, percent: (signed / price) * 100,
  };
  return { errors, impact };
}

/** Pounds rounded as far as an estimate like this deserves: to £10, or to £100 from £10,000. */
export function formatPounds(value: number) {
  const step = Math.abs(value) < 10_000 ? 10 : 100;
  return `£${(Math.round(Math.abs(value) / step) * step).toLocaleString('en-GB')}`;
}

/** The herd's average yield in the data, to the nearest 100 litres. */
export function typicalYield(farms: readonly { herd: number; litres: number }[]) {
  const cows = farms.reduce((sum, f) => sum + f.herd, 0);
  return cows ? Math.round(farms.reduce((sum, f) => sum + f.litres, 0) / cows / 100) * 100 : 0;
}
