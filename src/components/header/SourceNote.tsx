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
          <li>331,835 dairy cows: <Link href="https://www.daera-ni.gov.uk/news/results-june-agricultural-census-2026">DAERA June 2026 census</Link>.</li>
          <li>2.8 billion litres in 2025: <Link href="https://www.daera-ni.gov.uk/news/northern-ireland-agricultural-incomes-2025">DAERA agricultural incomes</Link>.</li>
          <li>About 3,050 farms, mean herd 109: the farm count is from trade press reporting of the 2025 census, not independently confirmed.</li>
        </ul>
        {assumptions && (
          <>
            <h3>TB herd incidence, {assumptions.tb_period}</h3>
            <p>
              By vet area: {published.map(([dvo, v]) => `${dvo} ${v.pct.toFixed(2)}%`).join(', ')} (<Link href="https://www.daera-ni.gov.uk/sites/default/files/2026-12/Tuberculosis%20-%20monthly%20statistics%20-%20October%202026.pdf">DAERA monthly TB statistics</Link>). DAERA lists Londonderry as Londonderry/Strabane. Each farm shows its area's rate, not a result for that farm. Which area a farm falls in is our approximation.
            </p>
          </>
        )}
        <h3>Places</h3>
        <p>Processor names and site towns are public. Plant positions are approximate, taken from public address listings. The two cross-border collection points are notional.</p>
        <p>
          Council districts: contains Ordnance Survey, Office for National Statistics, National Records Scotland and LPS data © Crown copyright and database right 2016, <Link href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</Link>, via <Link href="https://github.com/martinjc/UK-GeoJSON">UK-GeoJSON</Link>.
        </p>
        <p>Coastline and loughs used to keep farms on land: GSHHG (Wessel and Smith), LGPL. Basemap credits are shown on the map.</p>
        <form method="dialog"><button className="sources__close">Close</button></form>
      </dialog>
    </>
  );
}
