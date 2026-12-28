import { formatPounds, type PriceImpact } from '../../data/calculator';
import { formatPpl } from '../../data/series';

/** The answer. The region stays in place so that each new answer is read out. */
export function CalculatorResult({ impact, waiting }: { impact: PriceImpact | null; waiting: string }) {
  const way = !impact || impact.yearly === 0 ? null : impact.yearly < 0 ? 'less' : 'more';
  return (
    <div className="calc__result" aria-live="polite" aria-atomic="true" data-testid="calculator-result" data-way={way ?? 'none'}>
      {!impact && <p>{waiting}</p>}
      {impact && (
        <>
          <p className="calc__headline">{way ? `About ${formatPounds(impact.yearly)} ${way} a year` : 'No change'}</p>
          {way && <p>About {formatPounds(impact.monthly)} {way} in an average month.</p>}
          <dl>
            <div><dt>Milk income a year now</dt><dd>{formatPounds(impact.before)}</dd></div>
            <div><dt>After the change</dt><dd>{formatPounds(impact.after)}</dd></div>
            <div><dt>Price a litre</dt><dd>{formatPpl(impact.price)} to {formatPpl(impact.newPrice)}</dd></div>
            <div><dt>Litres a year</dt><dd>{Math.round(impact.litres).toLocaleString('en-GB')}</dd></div>
            <div><dt>Change in income</dt><dd>{way ? `${Math.abs(impact.percent).toFixed(1)}% ${way}` : 'None'}</dd></div>
          </dl>
        </>
      )}
    </div>
  );
}
