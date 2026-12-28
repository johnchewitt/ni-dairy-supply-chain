import { z } from 'zod';
import { useDataFile } from '../../data/useDataFile';
import { ErrorState, LoadingState } from '../common/States';
import { Value } from './Value';

// Read whole, so that anything added to the file shows here without a change to the code.
const everything = z.record(z.string(), z.unknown());

/** Every assumption, straight from assumptions.json. */
export function AboutContent() {
  const [file, retry] = useDataFile('assumptions.json', everything, 'list of assumptions');
  if (file.status === 'loading') return <LoadingState label="Loading the assumptions" />;
  if (file.status === 'error') return <ErrorState title="Assumptions unavailable" cause={file.error} onRetry={retry} />;
  return (
    <>
      <p>A demonstrator by ConsultingWhere. Every farm in it is invented. These are the figures and choices it was built from.</p>
      <Value value={file.data} path={[]} />
    </>
  );
}
