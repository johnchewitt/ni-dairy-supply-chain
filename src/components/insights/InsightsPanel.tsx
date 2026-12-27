import { SupplierList } from '../suppliers/SupplierList';
import { Panel } from '../common/Panel';

export function InsightsPanel() {
  return (
    <Panel name="insights" title="Insights">
      <SupplierList />
      <p className="panel__foot">Processor share and herd size charts arrive in Stage 3.</p>
    </Panel>
  );
}
