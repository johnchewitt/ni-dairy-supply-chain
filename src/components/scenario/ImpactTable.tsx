import { formatCount, formatLitres, formatPct } from '../../data/format';
import type { Processor } from '../../data/schema';
import type { ProcessorImpact } from '../../scenario/engine';

export function ImpactTable({ rows, processors }: { rows: readonly ProcessorImpact[]; processors: readonly Processor[] }) {
  return (
    <details className="chart-table" data-testid="impact-table">
      <summary>Show as a table</summary>
      <table>
        <caption className="visually-hidden">Milk affected by processor, synthetic data</caption>
        <thead>
          <tr><th scope="col">Processor</th><th scope="col">Farms</th><th scope="col">Milk a year</th><th scope="col">Of its milk</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.index}>
              <th scope="row">{processors[r.index]!.name}</th>
              <td>{formatCount(r.farms)}</td>
              <td>{formatLitres(r.litres)}</td>
              <td>{formatPct(r.pctOfProcessor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
