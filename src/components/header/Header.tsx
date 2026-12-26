import { Brand } from './Brand';
import { OverflowMenu } from './OverflowMenu';

export function Header() {
  return (
    <header className="header">
      <div className="brand">
        <Brand />
        <h1>NI Dairy Supply Chain</h1>
      </div>
      <span className="badge" data-testid="synthetic-badge">SYNTHETIC DATA</span>
      <div className="views" role="group" aria-label="Map view (available from Stage 5)">
        <button type="button" disabled aria-pressed="true">Supply chain</button>
        <button type="button" disabled aria-pressed="false">TB risk</button>
      </div>
      <OverflowMenu />
    </header>
  );
}
