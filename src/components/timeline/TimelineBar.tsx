import { useUiStore } from '../../state/uiStore';

export function TimelineBar() {
  const open = useUiStore((s) => s.open.timeline);
  if (!open) return null;
  return (
    <footer className="timeline" aria-label="Timeline">
      <span>Milk price and production timeline arrives in Stage 5</span>
      <div className="timeline__track" aria-hidden="true" />
    </footer>
  );
}
