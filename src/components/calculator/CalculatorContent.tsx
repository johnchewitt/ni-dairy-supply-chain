import { useMemo } from 'react';
import { calculate, typicalYield } from '../../data/calculator';
import { milkSeriesSchema } from '../../data/schema';
import { formatMonth, formatPpl, latestMonth, monthPoints } from '../../data/series';
import { useDataFile } from '../../data/useDataFile';
import { useCalculatorStore } from '../../state/calculatorStore';
import { useDataStore } from '../../state/dataStore';
import { CalculatorResult } from './CalculatorResult';
import { NumberField } from './NumberField';

/** What a price change means for one herd, from the farmer's own figures. */
export function CalculatorContent() {
  const [file, retry] = useDataFile('milk_series.json', milkSeriesSchema, 'milk price data');
  const farms = useDataStore((s) => s.data?.farms);
  const typed = useCalculatorStore();
  const usualYield = useMemo(() => (farms ? typicalYield(farms) : 0), [farms]);
  const latest = useMemo(() => (file.status === 'ready' ? latestMonth(monthPoints(file.data)) : null), [file]);
  const litresPerCow = typed.litresPerCow ?? (usualYield ? String(usualYield) : '');
  const price = typed.price ?? (latest ? latest.price.toFixed(2) : '');
  const { errors, impact } = calculate({ ...typed, litresPerCow, price });
  // While the latest price is on its way, an empty price box is not a mistake.
  const waitingForPrice = file.status === 'loading' && typed.price === null;
  const lastYear = latest && { falls: latest.priceChange < 0, amount: Math.abs(latest.priceChange).toFixed(2) };
  const presets = [{ label: '1p', amount: '1', falls: typed.falls }, ...(lastYear ? [{ label: `Same as the last year (${lastYear.falls ? 'down' : 'up'} ${lastYear.amount}p)`, ...lastYear }] : [])];
  return (
    <div className="calc">
      <div className="calc__fields">
        <NumberField label="Dairy cows" value={typed.cows} onChange={(cows) => typed.set({ cows })} error={errors.cows} placeholder="e.g. 100" />
        <NumberField label="Litres per cow a year" value={litresPerCow} onChange={(v) => typed.set({ litresPerCow: v })} error={errors.litresPerCow} hint="Yields vary a lot: use your own." />
        <NumberField
          label="Your price now, pence a litre" value={price} onChange={(v) => typed.set({ price: v })} error={waitingForPrice ? undefined : errors.price}
          hint={latest ? `NI average, ${formatMonth(latest.month)}: ${formatPpl(latest.price)}${latest.priceProvisional ? ' (provisional)' : ''}.` : undefined}
        />
      </div>
      {file.status === 'error' && (
        <p role="alert">The latest NI price could not be loaded, so type your own. <button type="button" className="link-button" onClick={retry}>Retry</button></p>
      )}
      <fieldset className="calc__change">
        <legend>Price change</legend>
        <div className="calc__row">
          <div className="calc__way">
            {[true, false].map((falls) => (
              <label key={String(falls)}>
                <input type="radio" name="calc-way" checked={typed.falls === falls} onChange={() => typed.set({ falls })} />
                <span>{falls ? 'Falls' : 'Rises'}</span>
              </label>
            ))}
          </div>
          <NumberField label="By, pence a litre" value={typed.amount} onChange={(amount) => typed.set({ amount })} error={errors.amount} />
        </div>
        <div className="calc__presets">
          {presets.map((p) => (
            <button key={p.label} type="button" aria-pressed={typed.amount === p.amount && typed.falls === p.falls} onClick={() => typed.set({ amount: p.amount, falls: p.falls })}>{p.label}</button>
          ))}
        </div>
      </fieldset>
      <CalculatorResult impact={impact} waiting={Object.keys(errors).length ? 'Check the figures above.' : 'Enter your number of cows to see the effect.'} />
      <p className="calc__caveat">This is milk income, <b>not profit</b>: feed and other costs are not taken off. It assumes the change lasts a year with the same milk output. It is a “what if”, not a forecast. Nothing you type is saved or sent.</p>
    </div>
  );
}
