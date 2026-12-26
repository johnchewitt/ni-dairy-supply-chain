import { EmptyState } from '../common/States';
import { Panel } from '../common/Panel';

export function FilterPanel() {
  return (
    <Panel name="filters" title="Filters">
      <EmptyState title="No filters yet">
        Processor, council district, herd size and DVO filters arrive in Stage 2.
      </EmptyState>
    </Panel>
  );
}
