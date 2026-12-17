import { ageInDays, type Sex } from "./baby";
import type { ProfileHistoryEntry } from "./profileHistory";
import { WHO_WEEKLY_LMS } from "./whoGrowth";

export type GrowthMetric = "weightKg" | "heightCm" | "headCm";
export type GrowthStandard = "preterm" | "who";

export const GROWTH_LABELS: Record<GrowthMetric, string> = {
  weightKg: "Weight",
  heightCm: "Height",
  headCm: "Head circumference",
};

export const GROWTH_UNITS: Record<GrowthMetric, string> = { weightKg: "kg", heightCm: "cm", headCm: "cm" };

const DUE_DAYS = 280;
const TERM_DAYS = 37 * 7;
const PRETERM_FIRST_DAY = 27 * 7;
const PRETERM_LAST_DAY = 64 * 7;
export const WHO_LAST_DAY = 728;

export interface GrowthReference {
  standard: GrowthStandard;
  valueAt: (z: number) => number;
  zOf: (value: number) => number;
}

export function daysEarly(gestationalDays: number | null): number {
  return gestationalDays !== null && gestationalDays < TERM_DAYS ? DUE_DAYS - gestationalDays : 0;
}

function pretermReference(metric: GrowthMetric, sex: Sex, weeks: number): GrowthReference {
  const male = sex === "male" ? 1 : 0;
  const inverseSquare = weeks ** -2;
  if (metric === "headCm") {
    const mean = 55.53617 - 852.0059 / weeks + 0.7957903 * male;
    const sd = 3.0582292 + 3910.05 * inverseSquare - 180.5625 / weeks;
    return { standard: "preterm", valueAt: (z) => mean + z * sd, zOf: (value) => (value - mean) / sd };
  }
  const [mean, sd] =
    metric === "weightKg"
      ? [
          2.591277 - 0.01155 * Math.sqrt(weeks) - 2201.705 * inverseSquare + 0.0911639 * male,
          0.1470258 + 505.92394 * inverseSquare - 140.0576 * inverseSquare * Math.log(weeks),
        ]
      : [
          4.136244 - 547.0018 * inverseSquare + 0.0026066 * weeks + 0.0314961 * male,
          0.050489 + 310.44761 * inverseSquare - 90.0742 * inverseSquare * Math.log(weeks),
        ];
  return { standard: "preterm", valueAt: (z) => Math.exp(mean + z * sd), zOf: (value) => (Math.log(value) - mean) / sd };
}

function whoReference(metric: GrowthMetric, sex: Sex, days: number): GrowthReference {
  const table = WHO_WEEKLY_LMS[metric][sex];
  const week = Math.min(Math.floor(days / 7), table.length - 2);
  const part = days / 7 - week;
  const [l, m, s] = table[week].map((v, i) => v + (table[week + 1][i] - v) * part);
  return {
    standard: "who",
    valueAt: (z) => (l === 0 ? m * Math.exp(s * z) : m * (1 + l * s * z) ** (1 / l)),
    zOf: (value) => (l === 0 ? Math.log(value / m) / s : ((value / m) ** l - 1) / (l * s)),
  };
}

export function growthReference(
  metric: GrowthMetric,
  sex: Sex,
  gestationalDays: number | null,
  ageDays: number,
): GrowthReference | null {
  if (ageDays < 0) return null;
  const early = daysEarly(gestationalDays);
  const sinceConception = DUE_DAYS - early + ageDays;
  if (early > 0 && sinceConception <= PRETERM_LAST_DAY) {
    return sinceConception < PRETERM_FIRST_DAY ? null : pretermReference(metric, sex, sinceConception / 7);
  }
  const days = ageDays - early;
  return days > WHO_LAST_DAY ? null : whoReference(metric, sex, days);
}

export function percentileOf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail =
    (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return 100 * (z >= 0 ? 1 - tail : tail);
}

export function percentileLabel(percentile: number): string {
  if (percentile < 1) return "below 1st";
  if (percentile > 99) return "above 99th";
  const n = Math.round(percentile);
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

export interface GrowthPoint {
  at: number;
  ageDays: number;
  value: number;
}

export function growthPoints(history: ProfileHistoryEntry[], metric: GrowthMetric, birthday: string): GrowthPoint[] {
  const byDay = new Map<number, GrowthPoint>();
  for (const entry of [...history].sort((a, b) => a.at - b.at)) {
    const change = entry.changes.find((c) => c.field === metric);
    if (!change) continue;
    const ageDays = ageInDays(birthday, new Date(entry.at));
    if (typeof change.to === "number" && change.to > 0 && ageDays >= 0) {
      byDay.set(ageDays, { at: entry.at, ageDays, value: change.to });
    } else {
      byDay.delete(ageDays);
    }
  }
  return [...byDay.values()];
}
