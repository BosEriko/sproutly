import { describe, expect, it } from "vitest";
import { daysFromLabel, parseSchedule, splitSchedules } from "./schedule";

const visit = (id: string, date: string) => ({ id, date, purpose: "Checkup", doctor: "", notes: "" });

describe("splitSchedules", () => {
  it("puts the soonest upcoming and the latest done first, with today still upcoming", () => {
    const { upcoming, done } = splitSchedules(
      [visit("c", "2027-03-01"), visit("a", "2026-12-01"), visit("t", "2026-12-17"), visit("b", "2026-12-16")],
      "2026-12-17",
    );
    expect(upcoming.map((s) => s.id)).toEqual(["t", "c"]);
    expect(done.map((s) => s.id)).toEqual(["b", "a"]);
  });
});

describe("daysFromLabel", () => {
  it("reads naturally near and far", () => {
    const label = (date: string) => daysFromLabel(date, "2026-12-17");
    expect(["2026-12-17", "2026-12-18", "2026-12-16", "2027-01-19", "2027-06-09", "2026-12-10"].map(label)).toEqual([
      "Today",
      "Tomorrow",
      "Yesterday",
      "in 33 days",
      "in 6 months",
      "7 days ago",
    ]);
  });
});

describe("parseSchedule", () => {
  it("needs a date and purpose, and trims text", () => {
    const body = { date: "2027-01-19", purpose: " Checkup ", doctor: "", notes: "" };
    expect(parseSchedule(body)).toEqual({ ...body, purpose: "Checkup" });
    expect(parseSchedule({ ...body, purpose: " " })).toBeNull();
    expect(parseSchedule({ ...body, date: "Jan 19" })).toBeNull();
    expect(parseSchedule({ ...body, notes: undefined })).toBeNull();
  });
});
