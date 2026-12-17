import { describe, expect, it } from "vitest";
import type { BottleEvent } from "./bottles";
import { EXPORT_COLUMNS, exportRows, toCsv, type ExportData } from "./exportCsv";

const at = (h: number, m = 0) => new Date(2026, 11, 1, h, m).getTime();
const event = (type: BottleEvent["type"], when: number): BottleEvent => ({ type, at: when, by: "u", byName: "Mom" });
const empty: ExportData = { bottles: [], diapers: [], schedules: [], vitamins: [], profileHistory: [] };
const column = (row: string[], name: (typeof EXPORT_COLUMNS)[number]) => row[EXPORT_COLUMNS.indexOf(name)];

describe("exportRows", () => {
  it("writes a header and one row per entry, oldest first", () => {
    const rows = exportRows({
      ...empty,
      diapers: [{ id: "d", kind: "dirty", at: at(9), size: "large" }],
      schedules: [{ id: "s", date: "2026-11-30", purpose: "Checkup", doctor: "", notes: "" }],
      vitamins: ["2026-12-01"],
    });
    expect(rows[0]).toEqual([...EXPORT_COLUMNS]);
    expect(rows.slice(1).map((r) => column(r, "Category"))).toEqual(["Schedule", "Vitamins", "Diaper"]);
    expect(column(rows[3], "Poop size")).toBe("Large");
  });

  it("includes a finished bottle's times, amount and feed length", () => {
    const [, row] = exportRows({
      ...empty,
      bottles: [
        {
          id: "x",
          status: "done",
          madeAt: at(14),
          spoilsAt: null,
          wasRefrigeratedOut: false,
          endReason: "finished",
          createdBy: "u",
          amountMl: 90,
          events: [event("made", at(14)), event("feed", at(14, 20)), event("finish", at(14, 35))],
        },
      ],
    });
    expect(column(row, "Date")).toBe("2026-12-01");
    expect(column(row, "Type")).toBe("Finished");
    expect(column(row, "Amount (ml)")).toBe("90");
    expect(column(row, "Fed")).toBe("2026-12-01 14:20");
    expect(column(row, "Ended")).toBe("2026-12-01 14:35");
    expect(column(row, "Feed length (min)")).toBe("15");
    expect(column(row, "By")).toBe("Mom");
  });

  it("adds one row per profile change", () => {
    const rows = exportRows({
      ...empty,
      profileHistory: [
        { id: "p", at: at(10), byName: "Dad", changes: [{ field: "weightKg", from: 2.5, to: 3 }, { field: "heightCm", from: null, to: 50 }] },
      ],
    });
    expect(rows.slice(1).map((r) => column(r, "Change"))).toEqual(["Weight 2.5 kg → 3 kg", "Height set to 50 cm"]);
  });
});

describe("toCsv", () => {
  it("quotes cells with commas, quotes or line breaks", () => {
    expect(toCsv([["a", "b,c"], ['say "hi"', "x\ny"]])).toBe('a,"b,c"\r\n"say ""hi""","x\ny"');
  });
});
