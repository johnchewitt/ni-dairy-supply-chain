import { useEffect, useRef, type ReactNode } from 'react';
import { useUiStore, type SidePanelName } from '../../state/uiStore';
import { focusToggle } from '../nav/focusToggle';
import { ErrorBoundary } from './ErrorBoundary';

interface Props { name: SidePanelName; title: string; children: ReactNode }

export function Panel({ name, title, children }: Props) {
  const open = useUiStore((s) => s.open[name]);
  const close = useUiStore((s) => s.close);
  const narrow = useUiStore((s) => s.narrow);
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  // On a phone the panel covers the map, so the keyboard goes with it unless it is already inside.
  useEffect(() => {
    const opened = open && !wasOpen.current;
    wasOpen.current = open;
    if (opened && narrow) requestAnimationFrame(() => { if (!panel.current?.contains(document.activeElement)) closeButton.current?.focus(); });
  }, [open, narrow]);
  return (
    <aside ref={panel} id={`panel-${name}`} className={`panel panel--${name}`} data-testid={`panel-${name}`} hidden={!open} aria-label={title}>
      <header className="panel__head">
        <h2>{title}</h2>
        <button ref={closeButton} type="button" className="icon-button" data-testid={`close-${name}`} onClick={() => { close(name); focusToggle(name); }} aria-label={`Close ${title}`}>
          ×
        </button>
      </header>
      <ErrorBoundary label={title}>{children}</ErrorBoundary>
    </aside>
  );
}
