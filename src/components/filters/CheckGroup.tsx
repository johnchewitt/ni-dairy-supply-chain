interface Option { value: string; label: string }
interface Props { title: string; options: readonly Option[]; selected: ReadonlySet<string>; onToggle: (value: string) => void; startOpen?: boolean }

/** A foldable list of tick boxes, with the number ticked shown when folded. */
export function CheckGroup({ title, options, selected, onToggle, startOpen }: Props) {
  return (
    <details className="group" open={startOpen}>
      <summary>
        {title}
        {selected.size > 0 && <span className="group__count">{selected.size} chosen</span>}
      </summary>
      <div role="group" aria-label={title}>
        {options.map(({ value, label }) => (
          <calcite-label key={value} layout="inline" alignment="start">
            <calcite-checkbox checked={selected.has(value)} oncalciteCheckboxChange={() => onToggle(value)} />
            {label}
          </calcite-label>
        ))}
      </div>
    </details>
  );
}
