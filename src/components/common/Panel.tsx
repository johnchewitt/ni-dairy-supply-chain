import type { ReactNode } from 'react';
import { useUiStore, type SidePanelName } from '../../state/uiStore';
import { focusToggle } from '../nav/focusToggle';
import { ErrorBoundary } from './ErrorBoundary';

interface Props { name: SidePanelName; title: string; children: ReactNode }

export function Panel({ name, title, children }: Props) {
  const open = useUiStore((s) => s.open[name]);
  const close = useUiStore((s) => s.close);
  return (
    <aside id={`panel-${name}`} className={`panel panel--${name}`} data-testid={`panel-${name}`} hidden={!open} aria-label={title}>
      <header className="panel__head">
        <h2>{title}</h2>
        <button type="button" className="icon-button" data-testid={`close-${name}`} onClick={() => { close(name); focusToggle(name); }} aria-label={`Close ${title}`}>
          ×
        </button>
      </header>
      <ErrorBoundary label={title}>{children}</ErrorBoundary>
    </aside>
  );
}
