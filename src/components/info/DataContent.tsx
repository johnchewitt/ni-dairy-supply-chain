import { milkSeriesSchema, provenanceSchema } from '../../data/schema';
import { useDataFile } from '../../data/useDataFile';
import { ErrorState, LoadingState } from '../common/States';
import { MilkTables } from './MilkTables';

/** Each dataset, whether it is real, and where it came from; then the milk figures in full. */
export function DataContent() {
  const [provenance, retryProvenance] = useDataFile('provenance.json', provenanceSchema, 'list of sources');
  const [series, retrySeries] = useDataFile('milk_series.json', milkSeriesSchema, 'milk price data');
  return (
    <>
      {provenance.status === 'loading' && <LoadingState label="Loading the sources" />}
      {provenance.status === 'error' && <ErrorState title="Sources unavailable" cause={provenance.error} onRetry={retryProvenance} />}
      {provenance.status === 'ready' && (
        <ul className="datasets">
          {provenance.data.datasets.map((d) => (
            <li key={d.name}>
              <h3>{d.name} <span className="kind" data-kind={d.kind}>{d.kind}</span></h3>
              <p>{d.what}</p>
              <p className="datasets__source">
                {d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.source}</a> : d.source} · {d.as_of}
              </p>
            </li>
          ))}
        </ul>
      )}
      {series.status === 'loading' && <LoadingState label="Loading the milk figures" />}
      {series.status === 'error' && <ErrorState title="Milk figures unavailable" cause={series.error} onRetry={retrySeries} />}
      {series.status === 'ready' && <MilkTables series={series.data} />}
    </>
  );
}
