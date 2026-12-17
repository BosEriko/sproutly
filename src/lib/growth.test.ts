import { describe, expect, it } from "vitest";
import { growthPoints, growthReference, percentileLabel, percentileOf } from "./growth";

const Z = [-1.880794, -1.281552, 0, 1.281552, 1.880794];

describe("growthReference", () => {
  it("matches the published INTERGROWTH-21st preterm tables", () => {
    const at = (metric: "weightKg" | "heightCm" | "headCm", sex: "male" | "female", weeks: number) =>
      Z.map((z) => growthReference(metric, sex, 189, weeks * 7 - 189)!.valueAt(z));
    const close = (actual: number[], expected: number[], digits: number) =>
      actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThanOrEqual(0.5 * 10 ** -digits + 1e-3));
    close(at("weightKg", "male", 27), [0.45, 0.51, 0.67, 0.88, 0.99], 2);
    close(at("weightKg", "male", 64), [6.12, 6.61, 7.79, 9.18, 9.91], 2);
    close(at("heightCm", "male", 29), [32.5, 33.7, 36.3, 39.2, 40.6], 1);
    close(at("heightCm", "female", 27), [27.8, 29.0, 31.7, 34.6, 36.1], 1);
    close(at("headCm", "male", 28), [22.9, 23.9, 25.9, 28.0, 28.9], 1);
    close(at("headCm", "female", 29), [23.4, 24.3, 26.2, 28.1, 28.9], 1);
  });

  it("matches the WHO medians for term babies by actual age", () => {
    expect(growthReference("weightKg", "male", 280, 0)!.valueAt(0)).toBeCloseTo(3.3464, 4);
    expect(growthReference("headCm", "male", null, 1)!.valueAt(0)).toBeCloseTo(34.56, 1);
    expect(growthReference("heightCm", "male", 259, 0)!.standard).toBe("who");
  });

  it("switches early babies from the preterm standard to WHO after 64 weeks, by corrected age", () => {
    const lastPreterm = 64 * 7 - 235;
    expect(growthReference("weightKg", "male", 235, lastPreterm)!.standard).toBe("preterm");
    const next = growthReference("weightKg", "male", 235, lastPreterm + 1)!;
    expect(next.standard).toBe("who");
    expect(next.valueAt(0)).toBeCloseTo(growthReference("weightKg", "male", 280, lastPreterm + 1 - 45)!.valueAt(0), 6);
  });

  it("has no reference before birth or past two years", () => {
    expect(growthReference("weightKg", "male", null, -1)).toBeNull();
    expect(growthReference("weightKg", "male", null, 800)).toBeNull();
  });

  it("converts values back to z-scores", () => {
    for (const age of [0, 60, 400]) {
      const ref = growthReference("weightKg", "female", 235, age)!;
      expect(ref.zOf(ref.valueAt(1.2))).toBeCloseTo(1.2, 6);
    }
  });
});

describe("percentiles", () => {
  it("turns z-scores into percentiles with readable labels", () => {
    expect(percentileOf(0)).toBeCloseTo(50, 4);
    expect(percentileOf(-1.880794)).toBeCloseTo(3, 3);
    expect(percentileOf(1.036433)).toBeCloseTo(85, 3);
    expect([0.2, 3, 11, 22, 45, 99.6].map(percentileLabel)).toEqual(["below 1st", "3rd", "11th", "22nd", "45th", "above 99th"]);
  });
});

describe("growthPoints", () => {
  it("keeps the last value of each day, oldest first", () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
    const entry = (id: string, when: number, to: number | null) => ({
      id,
      at: when,
      byName: "",
      changes: [{ field: "weightKg" as const, from: null, to }],
    });
    const points = growthPoints([entry("c", at(3, 9), 3.2), entry("b", at(1, 10), 3.1), entry("a", at(1, 8), 31)], "weightKg", "2026-12-01");
    expect(points.map((p) => [p.ageDays, p.value])).toEqual([[0, 3.1], [2, 3.2]]);
  });
});
