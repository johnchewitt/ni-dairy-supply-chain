import { useRef } from 'react';
import { useDataStore } from '../../state/dataStore';

function Link({ href, children }: { href: string; children: string }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}

/** Where the figures come from and which of them are ours. A native dialog keeps focus and closes on Escape. */
export function SourceNote() {
  const dialog = useRef<HTMLDialogElement>(null);
  const assumptions = useDataStore((s) => s.data?.assumptions);
  const published = Object.entries(assumptions?.tb_incidence_by_dvo ?? {}).filter(([, v]) => v.status === 'cited');
  return (
    <>
      <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Sources</button>
      <dialog ref={dialog} className="sources" aria-labelledby="sources-title">
        <h2 id="sources-title">Sources and method</h2>
        <h3>Invented for this demonstrator</h3>
        <p>Every farm, its location, herd and milk, its link to a processor, processor shares, the split between districts and the flood corridors.</p>
        <h3>Totals the invented farms are scaled to</h3>
        <ul>
          <li>330,673 dairy cows: <Link href="https://www.daera-ni.gov.uk/news/results-june-agricultural-census-2025">DAERA June 2025 census</Link>. A newer 2026 census is not yet applied.</li>
          <li>2.8 billion litres in 2025: <Link href="https://www.daera-ni.gov.uk/news/northern-ireland-agricultural-incomes-2025">DAERA agricultural incomes</Link>.</li>
          <li>About 3,050 farms, mean herd 108: trade press reporting of the census, not independently confirmed.</li>
        </ul>
        {assumptions && (
          <>
            <h3>TB herd incidence, {assumptions.tb_period}</h3>
            <p>
              Published: {published.map(([dvo, v]) => `${dvo} ${v.pct.toFixed(2)}%`).join(', ')} (<Link href="https://www.farmersjournal.ie/more/northern-ireland/ni-tb-rates-continue-on-a-downward-trend-914531">Irish Farmers Journal, DAERA figures</Link>). The other DVO areas are our estimates.
            </p>
          </>
        )}
        <h3>Places</h3>
        <p>Processor names and site towns are public. Site positions are approximate and typed by hand.</p>
        <p>
          Council districts: contains Ordnance Survey, Office for National Statistics, National Records Scotland and LPS data © Crown copyright and database right 2016, <Link href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</Link>, via <Link href="https://github.com/martinjc/UK-GeoJSON">UK-GeoJSON</Link>.
        </p>
        <p>Coastline and loughs used to keep farms on land: GSHHG (Wessel and Smith), LGPL. Basemap credits are shown on the map.</p>
        <form method="dialog"><button className="sources__close">Close</button></form>
      </dialog>
    </>
  );
}
