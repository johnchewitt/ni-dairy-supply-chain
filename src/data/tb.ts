/** Where the TB classes divide, in annual herd incidence %. A rate on a break belongs to the class below it. */
export const TB_BREAKS = [9, 11, 13] as const;
export const TB_LABELS = ['9% or less', 'Over 9 to 11%', 'Over 11 to 13%', 'Over 13%'] as const;

export function tbClass(pct: number) {
  const above = TB_BREAKS.findIndex((limit) => pct <= limit);
  return above === -1 ? TB_BREAKS.length : above;
}
