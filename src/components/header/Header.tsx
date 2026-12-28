import { useUiStore } from '../../state/uiStore';
import { Brand } from './Brand';
import { OverflowMenu } from './OverflowMenu';

export function Header() {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  return (
    <header className="header">
      <div className="brand">
        <Brand />
        <h1>NI Dairy Supply Chain</h1>
      </div>
      <span className="badge" data-testid="synthetic-badge">SYNTHETIC DATA</span>
      <div className="views" role="group" aria-label="Map view">
        <button type="button" data-testid="view-chain" aria-pressed={view === 'chain'} onClick={() => setView('chain')}>Supply chain</button>
        <button type="button" data-testid="view-tb" aria-pressed={view === 'tb'} onClick={() => setView('tb')}>TB risk</button>
      </div>
      <OverflowMenu />
    </header>
  );
}
