import type { Bath } from "./bath";
import type { Bottle } from "./bottles";
import { DIAPER_LABELS, POOP_SIZE_LABELS, type DiaperChange } from "./diaper";
import { feedingDuration } from "./feeding";
import { describeChange, type ProfileHistoryEntry } from "./profileHistory";
import type { SunlightDay } from "./sunlight";

export interface ExportData {
  bottles: Bottle[];
  diapers: DiaperChange[];
  baths: Bath[];
  sunlight: SunlightDay[];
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
  "Sunlight front (min)",
  "Sunlight back (min)",
  "Change",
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
    ...data.baths.map((b) => ({
      at: b.at,
      row: { Category: "Bath", Date: formatDate(b.at), Time: formatTime(b.at), Type: "Bath" },
    })),
    ...data.sunlight.map((s) => {
      const [y, m, d] = s.date.split("-").map(Number);
      return {
        at: new Date(y, m - 1, d).getTime(),
        row: {
          Category: "Sunlight",
          Date: s.date,
          Type: "Sunlight",
          "Sunlight front (min)": s.frontMin ?? "",
          "Sunlight back (min)": s.backMin ?? "",
        },
      };
    }),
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
