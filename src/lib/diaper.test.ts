import { describe, expect, it } from "vitest";
import { changesToday, countDiapers, hasPoop, isDiaperKind, isPoopSize, type DiaperChange } from "./diaper";

const at = (h: number, day = 16) => new Date(2026, 10, day, h).getTime();
const change = (kind: DiaperChange["kind"], time: number): DiaperChange => ({ id: `${kind}-${time}`, kind, at: time });

describe("changesToday", () => {
  it("keeps only changes since local midnight", () => {
    const changes = [change("wet", at(23, 15)), change("dirty", at(1)), change("wet", at(9))];
    expect(changesToday(changes, new Date(at(10))).map((c) => c.kind)).toEqual(["dirty", "wet"]);
  });
});

describe("countDiapers", () => {
  it("counts wet and dirty changes", () => {
    expect(countDiapers([change("wet", 1), change("dirty", 2), change("wet", 3), change("wet", 4)])).toEqual({
      wet: 3,
      dirty: 1,
    });
  });
});

describe("isDiaperKind", () => {
  it("only accepts known kinds", () => {
    expect(isDiaperKind("wet")).toBe(true);
    expect(isDiaperKind("both")).toBe(false);
    expect(isDiaperKind("sticky")).toBe(false);
    expect(isDiaperKind(undefined)).toBe(false);
  });
});

describe("isPoopSize", () => {
  it("only accepts small, medium and large", () => {
    expect(isPoopSize("small")).toBe(true);
    expect(isPoopSize("large")).toBe(true);
    expect(isPoopSize("huge")).toBe(false);
    expect(isPoopSize(undefined)).toBe(false);
  });
});

describe("hasPoop", () => {
  it("is true only for dirty", () => {
    expect(hasPoop("wet")).toBe(false);
    expect(hasPoop("dirty")).toBe(true);
  });
});
