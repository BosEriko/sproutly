import { describe, expect, it } from "vitest";
import { describeChange, parseProfile, profileChanges } from "./profileHistory";

const baby = { name: "Ana", birthday: "2026-11-01", weightKg: 3.2, heightCm: 50, headCm: 34, sex: "male" as const, gestationalDays: 235 };

describe("profileChanges", () => {
  it("lists only the fields that changed", () => {
    expect(profileChanges(baby, { ...baby, weightKg: 3.5 })).toEqual([{ field: "weightKg", from: 3.2, to: 3.5 }]);
    expect(profileChanges(baby, baby)).toEqual([]);
  });

  it("treats a missing profile as empty", () => {
    expect(profileChanges(null, { ...baby, heightCm: null, headCm: null, sex: null, gestationalDays: null })).toEqual([
      { field: "name", from: null, to: "Ana" },
      { field: "birthday", from: null, to: "2026-11-01" },
      { field: "weightKg", from: null, to: 3.2 },
    ]);
  });
});

describe("parseProfile", () => {
  it("accepts a valid profile and trims the name", () => {
    expect(parseProfile({ ...baby, name: "  Ana " })).toEqual(baby);
    expect(parseProfile({ name: "Ana", birthday: null, weightKg: null, heightCm: null, headCm: null, sex: null, gestationalDays: null })).not.toBeNull();
  });

  it("rejects bad values", () => {
    expect(parseProfile({ ...baby, name: " " })).toBeNull();
    expect(parseProfile({ ...baby, birthday: "Nov 1" })).toBeNull();
    expect(parseProfile({ ...baby, weightKg: -1 })).toBeNull();
    expect(parseProfile({ ...baby, heightCm: "50" })).toBeNull();
    expect(parseProfile({ ...baby, headCm: 101 })).toBeNull();
    expect(parseProfile({ ...baby, sex: "x" })).toBeNull();
    expect(parseProfile({ ...baby, gestationalDays: 33 })).toBeNull();
  });
});

describe("describeChange", () => {
  it("reads naturally for set, changed and cleared values", () => {
    expect(describeChange({ field: "weightKg", from: null, to: 3.2 })).toBe("Weight set to 3.2 kg");
    expect(describeChange({ field: "weightKg", from: 3.2, to: 3.5 })).toBe("Weight 3.2 kg → 3.5 kg");
    expect(describeChange({ field: "headCm", from: 37, to: 38 })).toBe("Head circumference 37 cm → 38 cm");
    expect(describeChange({ field: "headCm", from: 38, to: 38 })).toBe("Head circumference 38 cm (unchanged)");
    expect(describeChange({ field: "sex", from: null, to: "male" })).toBe("Sex set to Boy");
    expect(describeChange({ field: "gestationalDays", from: null, to: 235 })).toBe("Gestational age at birth set to 33 weeks 4 days");
    expect(describeChange({ field: "heightCm", from: 50, to: null })).toBe("Height cleared");
    expect(describeChange({ field: "birthday", from: null, to: "2026-11-01" })).toBe("Birthday set to Nov 1, 2026");
  });
});
