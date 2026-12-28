import { assumptionsSchema, districtsSchema, farmsFileSchema, processorsSchema, type Assumptions, type Districts, type Processor } from './schema';

export interface Farm {
  id: string; lat: number; lon: number; lgd: string; dvo: string; herd: number;
  litres: number; proc: number; plant: string; km: number | null; tb: number; flood: number;
}
/** `corridors` names the flood corridors by a farm's `flood` number; the first is the blank "none". */
export interface Dataset { farms: readonly Farm[]; corridors: readonly string[]; processors: readonly Processor[]; districts: Districts; assumptions: Assumptions }

export function parseFarms(json: unknown): Farm[] {
  const file = farmsFileSchema.parse(json);
  return file.rows.map(([id, lat, lon, lgd, dvo, herd, litres, proc, plant, km, tb, flood]) => {
    if (proc >= file.processors.length) throw new Error(`Farm ${id} names an unknown processor`);
    return { id, lat, lon, lgd, dvo, herd, litres, proc, plant, km, tb, flood };
  });
}

// These messages are shown to the user as they are.
const OFFLINE = 'The farm data could not be downloaded. Check your connection, then try again.';
const BAD_FILE = 'The farm data file is damaged or in an unexpected format, so it could not be read.';

async function fetchJson(name: string): Promise<unknown> {
  const response = await fetch(new URL(`./data/${name}`, document.baseURI)).catch(() => {
    throw new Error(OFFLINE);
  });
  if (!response.ok) throw new Error(`The server could not send the farm data (HTTP ${response.status}). Try again in a moment.`);
  return response.json().catch(() => {
    throw new Error(BAD_FILE);
  });
}

export async function loadDataset(): Promise<Dataset> {
  const [farms, processors, districts, assumptions] = await Promise.all([
    fetchJson('farms.json'),
    fetchJson('processors.json'),
    fetchJson('lgd_simplified.json'),
    fetchJson('assumptions.json'),
  ]);
  try {
    return Object.freeze({
      farms: Object.freeze(parseFarms(farms)),
      corridors: farmsFileSchema.shape.floods.parse((farms as { floods?: unknown }).floods),
      processors: processorsSchema.parse(processors),
      districts: districtsSchema.parse(districts),
      assumptions: assumptionsSchema.parse(assumptions),
    });
  } catch (cause) {
    throw new Error(BAD_FILE, { cause });
  }
}
