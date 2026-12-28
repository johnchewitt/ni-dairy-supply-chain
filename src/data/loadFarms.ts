import { badFile, fetchJson } from './fetchJson';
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

export async function loadDataset(): Promise<Dataset> {
  const [farms, processors, districts, assumptions] = await Promise.all([
    fetchJson('farms.json', 'farm data'),
    fetchJson('processors.json', 'farm data'),
    fetchJson('lgd_simplified.json', 'farm data'),
    fetchJson('assumptions.json', 'farm data'),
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
    throw new Error(badFile('farm data'), { cause });
  }
}
