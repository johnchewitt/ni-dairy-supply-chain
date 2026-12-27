import { SourceNote } from './SourceNote';

/** Shown on every screen: the app is public, and real processor names sit beside invented data. */
export function Caveat() {
  return (
    <aside className="caveat" aria-label="About this data" data-testid="caveat">
      <strong>Farm data is mocked up for this demonstrator.</strong> Farms, figures and processor links are not real.{' '}
      <span>Boundaries: OSNI Open Data.</span> <SourceNote />
    </aside>
  );
}
