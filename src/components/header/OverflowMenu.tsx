import { useUiStore } from '../../state/uiStore';

export function OverflowMenu() {
  const narrow = useUiStore((s) => s.narrow);
  const timeline = useUiStore((s) => s.open.timeline);
  const toggle = useUiStore((s) => s.toggle);
  const reset = useUiStore((s) => s.reset);
  return (
    <calcite-dropdown placement="bottom-end" data-testid="overflow">
      <calcite-action slot="trigger" icon="ellipsis" text="More actions" data-testid="overflow-trigger" />
      <calcite-dropdown-group selectionMode="none">
        <calcite-dropdown-item label="Reset layout" oncalciteDropdownItemSelect={reset}>
          Reset layout
        </calcite-dropdown-item>
        <calcite-dropdown-item label="Timeline" oncalciteDropdownItemSelect={() => toggle('timeline')}>
          {timeline ? 'Hide timeline' : 'Show timeline'}
        </calcite-dropdown-item>
      </calcite-dropdown-group>
      {/* The header view switcher does not fit on narrow screens, so it lives here. */}
      {narrow && (
        <calcite-dropdown-group selectionMode="none" groupTitle="Map view">
          <calcite-dropdown-item label="Supply chain view" disabled>Supply chain view (Stage 5)</calcite-dropdown-item>
          <calcite-dropdown-item label="TB risk view" disabled>TB risk view (Stage 5)</calcite-dropdown-item>
        </calcite-dropdown-group>
      )}
    </calcite-dropdown>
  );
}
