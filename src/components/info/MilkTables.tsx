import { formatCount } from '../../data/format';
import type { MilkSeries } from '../../data/schema';
import { annualFigures, formatMonth, formatPpl, monthPoints } from '../../data/series';

const litres = (millions: number) => `${formatCount(millions)}m`;

/** The timeline's figures as tables, and how to read them. */
export function MilkTables({ series }: { series: MilkSeries }) {
  const points = monthPoints(series);
  const years = annualFigures(series).slice(-10);
  return (
    <>
      <h3>How to read the milk price</h3>
      <p data-testid="outlook-note">{series.outlook_note}</p>
      <ul>{series.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      <details className="chart-table" data-testid="months-table">
        <summary>Last 13 months</summary>
        <table>
          <caption className="visually-hidden">Northern Ireland milk price and production by month, DAERA</caption>
          <thead><tr><th scope="col">Month</th><th scope="col">Pence a litre</th><th scope="col">Litres</th></tr></thead>
          <tbody>
            {points.slice(-13).reverse().map((p) => (
              <tr key={p.month}><th scope="row">{formatMonth(p.month)}{p.priceProvisional ? ' *' : ''}</th><td>{formatPpl(p.price)}</td><td>{p.production.toFixed(1)}m</td></tr>
            ))}
          </tbody>
        </table>
      </details>
      <details className="chart-table" data-testid="years-table">
        <summary>Last 10 years</summary>
        <table>
          <caption className="visually-hidden">Northern Ireland milk price and production by year, DAERA</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Average pence a litre</th><th scope="col">Litres</th></tr></thead>
          <tbody>
            {[...years].reverse().map((y) => (
              <tr key={y.year}><th scope="row">{y.months === 12 ? y.year : `${y.year}, ${y.months} months`}</th><td>{formatPpl(y.price)}</td><td>{litres(y.production)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="datasets__source">* Provisional price. Yearly prices are DAERA's published averages.</p>
    </>
  );
}
