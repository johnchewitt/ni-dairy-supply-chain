/**
 * What a disruption touches. Pure functions: no DOM, no ArcGIS, no stores.
 * Every scenario figure in the app comes from `impact()`.
 */
import type { Farm } from '../data/loadFarms';

/** A kind with no target chosen yet affects nothing and shows nothing. */
export type Scenario =
  | { kind: 'none' }
  | { kind: 'outage'; plant: string | null }
  | { kind: 'flood'; corridor: number | null }
  | { kind: 'tb'; dvo: string | null };
export type ScenarioKind = Scenario['kind'];

export const NO_SCENARIO: Scenario = { kind: 'none' };
/** The plant name the data gives farms that have no collection site. */
const NO_SITE = 'n/a';

export function isActive(s: Scenario) {
  if (s.kind === 'outage') return s.plant !== null;
  if (s.kind === 'flood') return s.corridor !== null;
  if (s.kind === 'tb') return s.dvo !== null;
  return false;
}

export const affectedByOutage = (farms: readonly Farm[], plant: string) => (plant === NO_SITE ? [] : farms.filter((f) => f.plant === plant));
/** Corridor 0 means "in no corridor". */
export const affectedByFlood = (farms: readonly Farm[], corridor: number) => (corridor > 0 ? farms.filter((f) => f.flood === corridor) : []);
export const affectedByTb = (farms: readonly Farm[], dvo: string) => farms.filter((f) => f.dvo === dvo);

export function affected(farms: readonly Farm[], s: Scenario): Farm[] {
  if (s.kind === 'outage' && s.plant !== null) return affectedByOutage(farms, s.plant);
  if (s.kind === 'flood' && s.corridor !== null) return affectedByFlood(farms, s.corridor);
  if (s.kind === 'tb' && s.dvo !== null) return affectedByTb(farms, s.dvo);
  return [];
}

export interface ProcessorImpact { index: number; farms: number; litres: number; pctOfProcessor: number }
export interface Impact {
  kind: Exclude<ScenarioKind, 'none'>;
  farms: readonly Farm[];
  count: number;
  cows: number;
  litres: number;
  /** The year's milk spread evenly over 365 days. */
  litresPerDay: number;
  /** Of the milk from the farms the filters leave. */
  pctOfShown: number;
  /** Of all the milk in the dataset, whatever the filters. */
  pctOfAll: number;
  byProcessor: readonly ProcessorImpact[];
  /** For a TB area only: herds expected to break down in a year if they did so at the area's rate. */
  expectedBreakdowns: number | null;
}

const percent = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

/** `shown` is what the filters leave; a scenario only ever counts farms that are on screen. */
export function impact(shown: readonly Farm[], scenario: Scenario, allLitres: number): Impact | null {
  if (scenario.kind === 'none' || !isActive(scenario)) return null;
  const farms = affected(shown, scenario);
  const supplied = new Map<number, number>();
  let shownLitres = 0;
  for (const farm of shown) {
    shownLitres += farm.litres;
    supplied.set(farm.proc, (supplied.get(farm.proc) ?? 0) + farm.litres);
  }
  const rows = new Map<number, { farms: number; litres: number }>();
  let litres = 0;
  let cows = 0;
  let breakdowns = 0;
  for (const farm of farms) {
    litres += farm.litres;
    cows += farm.herd;
    breakdowns += farm.tb / 100;
    const row = rows.get(farm.proc) ?? { farms: 0, litres: 0 };
    rows.set(farm.proc, { farms: row.farms + 1, litres: row.litres + farm.litres });
  }
  const byProcessor = [...rows]
    .map(([index, row]) => ({ index, ...row, pctOfProcessor: percent(row.litres, supplied.get(index)!) }))
    .sort((a, b) => b.litres - a.litres || a.index - b.index);
  return {
    kind: scenario.kind,
    farms,
    count: farms.length,
    cows,
    litres,
    litresPerDay: litres / 365,
    pctOfShown: percent(litres, shownLitres),
    pctOfAll: percent(litres, allLitres),
    byProcessor,
    expectedBreakdowns: scenario.kind === 'tb' ? breakdowns : null,
  };
}

export interface Ranked { scenario: Scenario; impact: Impact }

/** Every choice of one kind side by side, the most milk first. Choices with equal milk keep the order given. */
export function rank(shown: readonly Farm[], choices: readonly Scenario[], allLitres: number): Ranked[] {
  return choices
    .flatMap((scenario) => {
      const result = impact(shown, scenario, allLitres);
      return result ? [{ scenario, impact: result }] : [];
    })
    .sort((a, b) => b.impact.litres - a.impact.litres);
}

export function scenarioName(s: Scenario, corridors: readonly string[]) {
  if (s.kind === 'outage' && s.plant !== null) return `${s.plant} site closed`;
  if (s.kind === 'flood' && s.corridor !== null) return `Flood: ${corridors[s.corridor] ?? 'unknown corridor'}`;
  if (s.kind === 'tb' && s.dvo !== null) return `TB: ${s.dvo} vet area`;
  return '';
}

/** A TB area is exposure, not lost milk, so it is worded differently. */
export const riskLabel = (kind: Impact['kind']) => (kind === 'tb' ? 'In TB area' : 'At risk');
