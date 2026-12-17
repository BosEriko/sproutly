import type { Bottle } from "./bottles";
import { DIAPER_LABELS, POOP_SIZE_LABELS, type DiaperChange } from "./diaper";
import { feedingDuration } from "./feeding";
import { describeChange, type ProfileHistoryEntry } from "./profileHistory";
import type { Schedule } from "./schedule";

export interface ExportData {
  bottles: Bottle[];
  diapers: DiaperChange[];
  schedules: Schedule[];
  vitamins: string[];
  profileHistory: ProfileHistoryEntry[];
}

export const EXPORT_COLUMNS = [
  "Category",
  "Date",
  "Time",
  "Type",
  "Amount (ml)",
  "Made",
  "Fed",
  "Ended",
  "Feed length (min)",
  "Poop size",
  "Change",
  "Doctor",
  "Notes",
  "By",
] as const;

type Column = (typeof EXPORT_COLUMNS)[number];
type Row = Partial<Record<Column, string | number>>;

const pad = (n: number) => String(n).padStart(2, "0");

function formatDate(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatTime(ms: number) {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(ms: number | undefined) {
  return ms === undefined ? "" : `${formatDate(ms)} ${formatTime(ms)}`;
}

function bottleRow(b: Bottle): Row {
  const eventAt = (type: string) => b.events.find((e) => e.type === type)?.at;
  const duration = feedingDuration(b);
  const ended = b.endReason === "discarded" ? eventAt("discard") : eventAt("finish");
  return {
    Category: "Milk",
    Date: formatDate(b.madeAt),
    Time: formatTime(b.madeAt),
    Type: b.endReason === "discarded" ? "Discarded" : b.endReason === "finished" ? "Finished" : "In progress",
    "Amount (ml)": b.amountMl ?? "",
    Made: formatDateTime(b.madeAt),
    Fed: formatDateTime(eventAt("feed")),
    Ended: formatDateTime(ended),
    "Feed length (min)": duration === null ? "" : Math.round(duration / 60000),
    By: b.events.find((e) => e.type === "made")?.byName ?? "",
  };
}

export function exportRows(data: ExportData): string[][] {
  const rows: { at: number; row: Row }[] = [
    ...data.bottles.map((b) => ({ at: b.madeAt, row: bottleRow(b) })),
    ...data.diapers.map((d) => ({
      at: d.at,
      row: {
        Category: "Diaper",
        Date: formatDate(d.at),
        Time: formatTime(d.at),
        Type: DIAPER_LABELS[d.kind],
        "Poop size": d.size ? POOP_SIZE_LABELS[d.size] : "",
      },
    })),
    ...data.schedules.map((s) => ({
      at: new Date(`${s.date}T00:00`).getTime(),
      row: { Category: "Schedule", Date: s.date, Type: s.purpose, Doctor: s.doctor, Notes: s.notes },
    })),
    ...data.vitamins.map((date) => ({
      at: new Date(`${date}T00:00`).getTime(),
      row: { Category: "Vitamins", Date: date, Type: "Taken" },
    })),
    ...data.profileHistory.flatMap((entry) =>
      entry.changes.map((change) => ({
        at: entry.at,
        row: {
          Category: "Profile",
          Date: formatDate(entry.at),
          Time: formatTime(entry.at),
          Type: "Profile change",
          Change: describeChange(change),
          By: entry.byName,
        },
      })),
    ),
  ];
  rows.sort((a, b) => a.at - b.at);
  return [[...EXPORT_COLUMNS], ...rows.map(({ row }) => EXPORT_COLUMNS.map((c) => String(row[c] ?? "")))];
}

function escapeCell(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}
