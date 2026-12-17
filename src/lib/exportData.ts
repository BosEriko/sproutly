import { collection, getDocs, query, Timestamp, where, type DocumentData } from "firebase/firestore";
import { toBottle } from "./bottles";
import { BOTTLES_COLLECTION, DIAPERS_COLLECTION, PROFILE_HISTORY_COLLECTION, SCHEDULES_COLLECTION, VITAMINS_COLLECTION } from "./collections";
import { recentDayKeys } from "./days";
import { toDiaper } from "./diapers";
import { exportRows, toCsv } from "./exportCsv";
import { clientDb } from "./firebase";
import { toProfileHistoryEntry } from "./profile";
import { toSchedule } from "./schedules";

async function fetchSince<T>(
  path: string,
  field: string,
  start: Timestamp | string,
  convert: (id: string, data: DocumentData) => T,
): Promise<T[]> {
  const snap = await getDocs(query(collection(clientDb(), path), where(field, ">=", start)));
  return snap.docs.map((d) => convert(d.id, d.data()));
}

export async function downloadExport(): Promise<void> {
  const days = recentDayKeys(Date.now());
  const firstDay = days[0];
  const today = days[days.length - 1];
  const start = Timestamp.fromDate(new Date(`${firstDay}T00:00`));
  const [bottles, diapers, schedules, vitamins, profileHistory] = await Promise.all([
    fetchSince(BOTTLES_COLLECTION, "madeAt", start, toBottle),
    fetchSince(DIAPERS_COLLECTION, "at", start, toDiaper),
    fetchSince(SCHEDULES_COLLECTION, "date", firstDay, toSchedule),
    fetchSince(VITAMINS_COLLECTION, "date", firstDay, (id) => id),
    fetchSince(PROFILE_HISTORY_COLLECTION, "at", start, toProfileHistoryEntry),
  ]);
  const csv = toCsv(exportRows({ bottles, diapers, schedules: schedules.filter((s) => s.date <= today), vitamins, profileHistory }));
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `sproutly-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
