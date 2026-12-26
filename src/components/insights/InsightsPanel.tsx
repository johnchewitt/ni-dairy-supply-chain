import { EmptyState } from '../common/States';
import { Panel } from '../common/Panel';

export function InsightsPanel() {
  return (
    <Panel name="insights" title="Insights">
      <EmptyState title="No insights yet">
        Processor share and herd size charts arrive in Stage 3. Scenario impact follows in Stage 4.
      </EmptyState>
    </Panel>
  );
}
