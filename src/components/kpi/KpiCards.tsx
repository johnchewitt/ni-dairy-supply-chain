const CARDS = ['Farms', 'Cows', 'Litres a year', 'At risk'];

export function KpiCards() {
  return (
    <ul className="kpis" aria-label="Key figures, loading from Stage 2">
      {CARDS.map((label) => (
        <li key={label} className="kpi">
          <span>{label}</span>
          <div className="skeleton" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
