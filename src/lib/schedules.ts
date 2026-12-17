import type { User } from "firebase/auth";
import { collection, onSnapshot, orderBy, query, type DocumentData } from "firebase/firestore";
import { apiRequest } from "./api";
import { SCHEDULES_COLLECTION } from "./collections";
import { clientDb } from "./firebase";
import type { Schedule, ScheduleDetails } from "./schedule";

export function toSchedule(id: string, data: DocumentData): Schedule {
  return { id, date: data.date, purpose: data.purpose ?? "", doctor: data.doctor ?? "", notes: data.notes ?? "" };
}

export function subscribeSchedules(onChange: (schedules: Schedule[]) => void, onError: (error: Error) => void): () => void {
  const q = query(collection(clientDb(), SCHEDULES_COLLECTION), orderBy("date"));
  return onSnapshot(q, (snap) => onChange(snap.docs.map((d) => toSchedule(d.id, d.data()))), onError);
}

export function addSchedule(details: ScheduleDetails, user: User) {
  return apiRequest(user, "/api/schedules", { method: "POST", body: JSON.stringify(details) });
}

export function updateSchedule(id: string, details: ScheduleDetails, user: User) {
  return apiRequest(user, `/api/schedules/${id}`, { method: "PATCH", body: JSON.stringify(details) });
}

export function deleteSchedule(id: string, user: User) {
  return apiRequest(user, `/api/schedules/${id}`, { method: "DELETE" });
}
