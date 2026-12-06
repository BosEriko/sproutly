import { collection, getDocs, type DocumentData } from "firebase/firestore";
import { toBath } from "./baths";
import { toBottle } from "./bottles";
import { BATHS_COLLECTION, BOTTLES_COLLECTION, DIAPERS_COLLECTION, PROFILE_HISTORY_COLLECTION, SUNLIGHT_COLLECTION } from "./collections";
import { toDiaper } from "./diapers";
import { exportRows, toCsv } from "./exportCsv";
import { clientDb } from "./firebase";
import { toProfileHistoryEntry } from "./profile";
import { toSunlightDay } from "./sunlightDays";

async function fetchAll<T>(path: string, convert: (id: string, data: DocumentData) => T): Promise<T[]> {
  const snap = await getDocs(collection(clientDb(), path));
  return snap.docs.map((d) => convert(d.id, d.data()));
}

export async function downloadExport(): Promise<void> {
  const [bottles, diapers, baths, sunlight, profileHistory] = await Promise.all([
    fetchAll(BOTTLES_COLLECTION, toBottle),
    fetchAll(DIAPERS_COLLECTION, toDiaper),
    fetchAll(BATHS_COLLECTION, toBath),
    fetchAll(SUNLIGHT_COLLECTION, toSunlightDay),
    fetchAll(PROFILE_HISTORY_COLLECTION, toProfileHistoryEntry),
  ]);
  const csv = toCsv(exportRows({ bottles, diapers, baths, sunlight, profileHistory }));
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `sproutly-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
