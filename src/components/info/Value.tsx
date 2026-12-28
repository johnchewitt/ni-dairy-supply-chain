import { formatCount } from '../../data/format';

// Plainer headings for the keys in assumptions.json. A key that is not listed shows with its underscores removed.
const LABELS: Record<string, string> = {
  targets: 'Figures the synthetic farms are scaled to', n_farms: 'Farms', total_cows: 'Dairy cows', total_litres: 'Litres a year', avg_herd: 'Average herd',
  share_herds_100_or_more: 'Herds with 100 cows or more', processor_shares_assumption: 'Processor shares of milk (estimates)', processor_shares_basis: 'Where the shares come from',
  tb_period: 'TB figures cover', tb_incidence_by_dvo: 'TB herd incidence by vet area', pct: 'Rate', status: 'Status', ni_tb_incidence_cited: 'TB herd incidence, all Northern Ireland',
  gravity_lambda_km: 'Distance used to link farms to processors (km)', flood_corridors: 'Flood corridors', flood_buffer_km: 'Flood band either side of the line (km)',
  flood_lines: 'Flood corridor lines (latitude, longitude)', farm_locations: 'Farm locations', note: 'Note', census: 'Census', source: 'Source', url: 'Link', tables: 'Tables',
  farms_by_district: 'Farms by council district', farms_by_district_basis: 'How district farm numbers were made',
};

function figure(value: number, path: string[]) {
  if (path.includes('processor_shares_assumption') || path.at(-1)?.startsWith('share_')) return `${+(value * 100).toFixed(1)}%`;
  if (path.at(-1) === 'pct' || path.at(-1) === 'ni_tb_incidence_cited') return `${value}%`;
  return Number.isInteger(value) ? formatCount(value) : String(value);
}

/** Any part of the assumptions file: a figure, some text, a list or a group of these. */
export function Value({ value, path }: { value: unknown; path: string[] }) {
  if (typeof value === 'number') return <>{figure(value, path)}</>;
  if (typeof value === 'string') return value.startsWith('https://') ? <a href={value} target="_blank" rel="noreferrer">{value}</a> : <>{value}</>;
  if (Array.isArray(value)) return <>{value.map((v) => (Array.isArray(v) ? v.join(', ') : String(v))).join('; ')}</>;
  if (value === null || typeof value !== 'object') return <>{String(value)}</>;
  return (
    <dl className="assumptions">
      {Object.entries(value).map(([key, inner]) => (
        <div key={key} data-key={path.length ? undefined : key}>
          {/* Names of areas and processors are already words. */}
          <dt>{LABELS[key] ?? key.replace(/_/g, ' ')}</dt>
          <dd><Value value={inner} path={[...path, key]} /></dd>
        </div>
      ))}
    </dl>
  );
}
