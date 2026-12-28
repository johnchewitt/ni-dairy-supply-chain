import { describe, expect, it } from 'vitest';
import { calculate, formatPounds, parseAmount, typicalYield, type CalculatorInput } from './calculator';

const herd: CalculatorInput = { cows: '100', litresPerCow: '8,400', price: '37.04', amount: '1', falls: true };

describe('price calculator', () => {
  it('works out a fall of 1p on 100 cows', () => {
    const { impact, errors } = calculate(herd);
    expect(errors).toEqual({});
    expect(impact!.litres).toBe(840_000);
    expect(impact!.yearly).toBeCloseTo(-8_400);
    expect(impact!.monthly).toBeCloseTo(-700);
    expect(impact!.before).toBeCloseTo(311_136);
    expect(impact!.after).toBeCloseTo(302_736);
    expect(impact!.newPrice).toBeCloseTo(36.04);
    expect(impact!.percent).toBeCloseTo(-2.7, 2);
  });

  it('works out a rise, and no change', () => {
    expect(calculate({ ...herd, falls: false, amount: '2.5' }).impact!.yearly).toBeCloseTo(21_000);
    expect(calculate({ ...herd, amount: '0' }).impact!.yearly).toBeCloseTo(0);
  });

  it('waits for a number of cows without calling it an error', () => {
    expect(calculate({ ...herd, cows: ' ' })).toEqual({ errors: {}, impact: null });
  });

  it('says what is wrong with each field', () => {
    const { errors, impact } = calculate({ cows: '2.5', litresPerCow: '20', price: 'abc', amount: '-1', falls: true });
    expect(impact).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(['amount', 'cows', 'litresPerCow', 'price']);
  });

  it('will not let the price fall to nothing, but lets it rise that far', () => {
    expect(calculate({ ...herd, amount: '37.04' }).errors.amount).toMatch(/smaller than the price/);
    expect(calculate({ ...herd, amount: '37.04', falls: false }).impact).not.toBeNull();
  });

  it('reads and writes numbers the British way', () => {
    expect([parseAmount('1,250'), parseAmount('.5'), parseAmount('4.'), parseAmount('1e3'), parseAmount('')]).toEqual([1250, 0.5, 4, null, null]);
    expect([formatPounds(-8_400), formatPounds(843), formatPounds(311_136)]).toEqual(['£8,400', '£840', '£311,100']);
  });

  it('takes the typical yield from the farms', () => {
    expect(typicalYield([{ herd: 100, litres: 800_000 }, { herd: 50, litres: 470_000 }])).toBe(8_500);
    expect(typicalYield([])).toBe(0);
  });
});
