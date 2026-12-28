import { useUiStore } from '../../state/uiStore';

export function NavRail() {
  const open = useUiStore((s) => s.open);
  const toggle = useUiStore((s) => s.toggle);
  const showMap = useUiStore((s) => s.showMap);
  const openDialog = useUiStore((s) => s.openDialog);
  const show = useUiStore((s) => s.show);
  const tab = useUiStore((s) => s.insightsTab);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const mapOnly = !open.filters && !open.insights;
  // Scenarios live in the Insights panel, so this opens it on that view, and closes it from there.
  const scenarios = open.insights && tab === 'scenario';
  const toggleScenarios = () => {
    if (scenarios) return toggle('insights');
    setTab('scenario');
    show('insights');
  };
  return (
    <nav className="rail" aria-label="Main">
      <calcite-action-bar expandDisabled layout="vertical">
        <calcite-action icon="map" text="Map" label="Map: close side panels" data-testid="show-map" active={mapOnly} aria={{ pressed: mapOnly }} onClick={showMap} />
        <calcite-action icon="filter" text="Filters" id="toggle-filters" data-testid="toggle-filters" active={open.filters} aria={{ pressed: open.filters }} onClick={() => toggle('filters')} />
        <calcite-action icon="graph-bar" text="Insights" id="toggle-insights" data-testid="toggle-insights" active={open.insights} aria={{ pressed: open.insights }} onClick={() => toggle('insights')} />
        <calcite-action icon="graph-time-series" text="Timeline" data-testid="toggle-timeline" active={open.timeline} aria={{ pressed: open.timeline }} onClick={() => toggle('timeline')} />
        <calcite-action icon="flash" text="Scenarios" id="toggle-scenarios" data-testid="nav-scenarios" active={scenarios} aria={{ pressed: scenarios }} onClick={toggleScenarios} />
        <calcite-action icon="data" text="Data" label="Data: where the figures come from" data-testid="nav-data" onClick={() => openDialog('data')} />
        <calcite-action icon="information" text="About" label="About: what is assumed" data-testid="nav-about" onClick={() => openDialog('about')} />
      </calcite-action-bar>
    </nav>
  );
}
