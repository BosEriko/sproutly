import type { User } from "firebase/auth";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { apiRequest } from "./api";
import { VITAMINS_COLLECTION } from "./collections";
import { clientDb } from "./firebase";

export function subscribeVitamins(onChange: (dates: string[]) => void, onError: (error: Error) => void): () => void {
  const q = query(collection(clientDb(), VITAMINS_COLLECTION), orderBy("date", "desc"), limit(20));
  return onSnapshot(q, (snap) => onChange(snap.docs.map((d) => d.id)), onError);
}

export function setVitamins(date: string, taken: boolean, user: User) {
  return taken
    ? apiRequest(user, "/api/vitamins", { method: "POST", body: JSON.stringify({ date }) })
    : apiRequest(user, `/api/vitamins/${date}`, { method: "DELETE" });
}
