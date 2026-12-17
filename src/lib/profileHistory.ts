import { weeksAndDays, MAX_GESTATIONAL_DAYS, MIN_GESTATIONAL_DAYS, SEX_LABELS, type BabyProfile, type Sex } from "./baby";

export const PROFILE_FIELDS = ["name", "birthday", "weightKg", "heightCm", "headCm", "sex", "gestationalDays"] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];
type HistoryField = ProfileField | "chestCm";

export interface ProfileChange {
  field: HistoryField;
  from: string | number | null;
  to: string | number | null;
}

export interface ProfileHistoryEntry {
  id: string;
  at: number;
  byName: string;
  changes: ProfileChange[];
}

const EMPTY: BabyProfile = {
  name: "",
  birthday: null,
  weightKg: null,
  heightCm: null,
  headCm: null,
  sex: null,
  gestationalDays: null,
};

export function profileChanges(before: BabyProfile | null, after: BabyProfile): ProfileChange[] {
  const prev = before ?? EMPTY;
  return PROFILE_FIELDS.filter((field) => prev[field] !== after[field]).map((field) => ({
    field,
    from: prev[field] === "" ? null : prev[field],
    to: after[field] === "" ? null : after[field],
  }));
}

function isNumberIn(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

export function parseProfile(body: Record<string, unknown>): BabyProfile | null {
  const { name, birthday, weightKg, heightCm, headCm, sex, gestationalDays } = body;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 60) return null;
  if (birthday !== null && (typeof birthday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(birthday))) return null;
  if (weightKg !== null && !isNumberIn(weightKg, 50)) return null;
  if (heightCm !== null && !isNumberIn(heightCm, 150)) return null;
  if (headCm !== null && !isNumberIn(headCm, 100)) return null;
  if (sex !== null && sex !== "male" && sex !== "female") return null;
  if (
    gestationalDays !== null &&
    (!isNumberIn(gestationalDays, MAX_GESTATIONAL_DAYS) || !Number.isInteger(gestationalDays) || gestationalDays < MIN_GESTATIONAL_DAYS)
  ) {
    return null;
  }
  return { name: name.trim(), birthday, weightKg, heightCm, headCm, sex, gestationalDays };
}

const LABELS: Record<HistoryField, string> = {
  name: "Name",
  birthday: "Birthday",
  weightKg: "Weight",
  heightCm: "Height",
  headCm: "Head circumference",
  chestCm: "Chest circumference",
  sex: "Sex",
  gestationalDays: "Gestational age at birth",
};

function formatValue(field: HistoryField, value: string | number): string {
  if (field === "weightKg") return `${value} kg`;
  if (field === "heightCm" || field === "headCm" || field === "chestCm") return `${value} cm`;
  if (field === "sex") return SEX_LABELS[value as Sex];
  if (field === "gestationalDays") return weeksAndDays(Number(value));
  if (field === "birthday") {
    const [y, m, d] = String(value).split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  return String(value);
}

export function describeChange({ field, from, to }: ProfileChange): string {
  const label = LABELS[field];
  if (to === null) return `${label} cleared`;
  if (from === null) return `${label} set to ${formatValue(field, to)}`;
  if (from === to) return `${label} ${formatValue(field, to)} (unchanged)`;
  return `${label} ${formatValue(field, from)} → ${formatValue(field, to)}`;
}
