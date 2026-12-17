import { isDateKey } from "./dateKey";

export interface ScheduleDetails {
  date: string;
  purpose: string;
  doctor: string;
  notes: string;
}

export interface Schedule extends ScheduleDetails {
  id: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const MAX_PURPOSE = 120;
export const MAX_DOCTOR = 80;
export const MAX_NOTES = 1000;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string" || value.trim().length > max) return null;
  return value.trim();
}

export function parseSchedule(body: Record<string, unknown>): ScheduleDetails | null {
  const purpose = text(body.purpose, MAX_PURPOSE);
  const doctor = text(body.doctor, MAX_DOCTOR);
  const notes = text(body.notes, MAX_NOTES);
  if (!isDateKey(body.date) || !purpose || doctor === null || notes === null) return null;
  return { date: body.date, purpose, doctor, notes };
}

export function splitSchedules(schedules: Schedule[], today: string) {
  const sorted = [...schedules].sort((a, b) => a.date.localeCompare(b.date));
  return {
    upcoming: sorted.filter((s) => s.date >= today),
    done: sorted.filter((s) => s.date < today).reverse(),
  };
}

export function daysFromLabel(date: string, today: string): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const distance = Math.abs(days);
  const amount = distance < 60 ? `${distance} days` : `${Math.round(distance / 30.4375)} months`;
  return days > 0 ? `in ${amount}` : `${amount} ago`;
}
