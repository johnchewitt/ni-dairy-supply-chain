import { z } from 'zod';

export const farmsFileSchema = z.object({
  cols: z.tuple([z.literal('id'), z.literal('lat'), z.literal('lon'), z.literal('lgd'), z.literal('dvo'), z.literal('herd'), z.literal('litres'), z.literal('proc'), z.literal('plant'), z.literal('km'), z.literal('tb'), z.literal('flood')]),
  processors: z.array(z.string()).min(1),
  floods: z.array(z.string()),
  rows: z.array(
    z.tuple([
      z.string().startsWith('SYN'),
      z.number().min(54).max(55.5),
      z.number().min(-8.3).max(-5.3),
      z.string(),
      z.string(),
      z.number().int().positive(),
      z.number().positive(),
      z.number().int().nonnegative(),
      z.string(),
      z.number().nonnegative().nullable(),
      z.number().nonnegative(),
      z.number().int().nonnegative(),
    ]),
  ),
});

export const processorsSchema = z.array(
  z.object({
    name: z.string(),
    share: z.number(),
    sites: z.array(z.object({ name: z.string(), lat: z.number(), lon: z.number() })),
  }),
);

const ring = z.array(z.array(z.number()));
export const districtsSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({ name: z.string() }),
      geometry: z.discriminatedUnion('type', [
        z.object({ type: z.literal('Polygon'), coordinates: z.array(ring) }),
        z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(z.array(ring)) }),
      ]),
    }),
  ),
});

export const assumptionsSchema = z.object({
  tb_period: z.string(),
  flood_buffer_km: z.number().positive(),
  /** Each corridor's centre line as [lat, lon] points. */
  flood_lines: z.record(z.string(), z.array(z.tuple([z.number(), z.number()])).min(2)),
  tb_incidence_by_dvo: z.record(z.string(), z.object({ pct: z.number(), status: z.enum(['cited', 'estimated']) })),
});

export type Assumptions = z.infer<typeof assumptionsSchema>;
export type Processor = z.infer<typeof processorsSchema>[number];
export type Districts = z.infer<typeof districtsSchema>;
