import { formatCount, formatLitres, formatPct } from '../../../data/format';
import type { Processor } from '../../../data/schema';
import type { herdHistogram, processorShares } from '../../../state/selectors';
import { useUiStore } from '../../../state/uiStore';

interface ShareProps { shares: ReturnType<typeof processorShares>; processors: readonly Processor[] }

/** The share chart as figures. Its names highlight a processor from the keyboard, as the bars do by pointer. */
export function ShareTable({ shares, processors }: ShareProps) {
  const iso = useUiStore((s) => s.iso);
  const toggleIso = useUiStore((s) => s.toggleIso);
  return (
    <details className="chart-table" data-testid="share-table">
      <summary>Show milk shares as a table</summary>
      <table>
        <caption className="visually-hidden">Milk by processor, synthetic data</caption>
        <thead>
          <tr><th scope="col">Processor</th><th scope="col">Farms</th><th scope="col">Milk a year</th><th scope="col">Share</th></tr>
        </thead>
        <tbody>
          {shares.map((s) => (
            <tr key={s.index}>
              <th scope="row">
                <button type="button" aria-pressed={iso === s.index} onClick={() => toggleIso(s.index)}>{processors[s.index]!.name}</button>
              </th>
              <td>{formatCount(s.farms)}</td>
              <td>{formatLitres(s.litres)}</td>
              <td>{formatPct(s.pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function HerdTable({ bins }: { bins: ReturnType<typeof herdHistogram> }) {
  const total = bins.reduce((a, b) => a + b.farms, 0);
  return (
    <details className="chart-table" data-testid="herd-table">
      <summary>Show herd sizes as a table</summary>
      <table>
        <caption className="visually-hidden">Farms by cows per herd, synthetic data</caption>
        <thead>
          <tr><th scope="col">Cows per herd</th><th scope="col">Farms</th><th scope="col">Share</th></tr>
        </thead>
        <tbody>
          {bins.map((b) => (
            <tr key={b.from}>
              <th scope="row">{b.label}</th>
              <td>{formatCount(b.farms)}</td>
              <td>{formatPct((b.farms / total) * 100)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
