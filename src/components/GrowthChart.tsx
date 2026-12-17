"use client";

import { Tooltip } from "antd";
import { ageInDays, weeksAndDays, type BabyProfile } from "@/lib/baby";
import {
  daysEarly,
  GROWTH_LABELS,
  GROWTH_UNITS,
  growthPoints,
  growthReference,
  percentileLabel,
  percentileOf,
  WHO_LAST_DAY,
  type GrowthMetric,
} from "@/lib/growth";
import type { ProfileHistoryEntry } from "@/lib/profileHistory";

const WIDTH = 340;
const HEIGHT = 250;
const PAD = { top: 18, right: 32, bottom: 34, left: 30 };
const LINES = [
  { z: -1.880794, label: "3rd" },
  { z: -1.036433, label: "15th" },
  { z: 0, label: "50th" },
  { z: 1.036433, label: "85th" },
  { z: 1.880794, label: "97th" },
];
const MONTH = 30.4375;

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

function niceStep(span: number) {
  return [0.5, 1, 2, 5, 10, 20].find((step) => span / step <= 7) ?? 50;
}

function ticks(from: number, to: number, step: number) {
  return Array.from({ length: Math.floor(to / step) - Math.ceil(from / step) + 1 }, (_, i) => (Math.ceil(from / step) + i) * step);
}

export function GrowthChart({
  metric,
  profile,
  history,
  now,
}: {
  metric: GrowthMetric;
  profile: BabyProfile;
  history: ProfileHistoryEntry[];
  now: number;
}) {
  const { birthday, sex, gestationalDays } = profile;
  if (!birthday || !sex) {
    return <p className="text-muted">Add a birthday and sex in Baby details to see the growth chart.</p>;
  }

  const unit = GROWTH_UNITS[metric];
  const early = daysEarly(gestationalDays);
  const lastDay = WHO_LAST_DAY + early;
  const maxDay = Math.min(lastDay, Math.max(91, Math.ceil(ageInDays(birthday, new Date(now)) * 1.25)));
  const points = growthPoints(history, metric, birthday).filter((p) => p.ageDays <= maxDay);

  const samples = Array.from({ length: maxDay + 1 }, (_, day) => ({
    day,
    reference: growthReference(metric, sex, gestationalDays, day),
  }));
  const segments = (["preterm", "who"] as const)
    .map((standard) =>
      samples.flatMap(({ day, reference }) =>
        reference?.standard === standard ? [{ day, values: LINES.map(({ z }) => reference.valueAt(z)) }] : [],
      ),
    )
    .filter((segment) => segment.length > 1);

  const everything = [...segments.flat().flatMap((s) => s.values), ...points.map((p) => p.value)];
  const span = Math.max(...everything) - Math.min(...everything);
  const step = niceStep(span);
  const low = Math.floor(Math.min(...everything) / step) * step;
  const high = Math.ceil(Math.max(...everything) / step) * step;

  const x = (day: number) => PAD.left + (day / maxDay) * (WIDTH - PAD.left - PAD.right);
  const y = (value: number) => HEIGHT - PAD.bottom - ((value - low) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
  const path = (coords: [number, number][]) => coords.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join("");
  const line = (segment: (typeof segments)[number], i: number) => path(segment.map((s) => [x(s.day), y(s.values[i])]));
  const band = (segment: (typeof segments)[number], from: number, to: number) =>
    `${path([
      ...segment.map((s): [number, number] => [x(s.day), y(s.values[from])]),
      ...[...segment].reverse().map((s): [number, number] => [x(s.day), y(s.values[to])]),
    ])}Z`;

  const inWeeks = maxDay <= 26 * 7;
  const unitDays = inWeeks ? 7 : MONTH;
  const xTicks = ticks(0, maxDay / unitDays, inWeeks ? (maxDay > 13 * 7 ? 4 : 2) : maxDay > 12 * MONTH ? 3 : 2);
  const ending = segments[segments.length - 1]?.at(-1);

  const measured = points
    .map((p) => {
      const reference = growthReference(metric, sex, gestationalDays, p.ageDays);
      return { ...p, percentile: reference ? percentileLabel(percentileOf(reference.zOf(p.value))) : null };
    })
    .reverse();
  const latest = measured[0];

  return (
    <div>
      {latest && (
        <p className="font-hand text-3xl leading-tight font-bold">
          {latest.value} {unit}
          {latest.percentile && <span className="text-accent"> · {latest.percentile} percentile</span>}
        </p>
      )}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 block w-full"
        role="img"
        aria-label={`${GROWTH_LABELS[metric]} growth chart with 3rd to 97th percentile curves`}
        fontSize={10}
      >
        {ticks(low, high, step).map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(value)} y2={y(value)} stroke="var(--line)" />
            <text x={PAD.left - 5} y={y(value) + 3.5} textAnchor="end" fill="var(--muted)">
              {value}
            </text>
          </g>
        ))}
        <text x={PAD.left - 5} y={9} textAnchor="end" fill="var(--muted)">
          {unit}
        </text>
        {segments.map((segment) => (
          <g key={segment[0].day} fill="none">
            <path d={band(segment, 0, 4)} fill="var(--sticky-mint)" fillOpacity={0.35} />
            <path d={band(segment, 1, 3)} fill="var(--sticky-mint)" fillOpacity={0.55} />
            {LINES.map(({ label }, i) => (
              <path key={label} d={line(segment, i)} stroke="var(--accent)" strokeOpacity={i === 2 ? 1 : 0.4} strokeWidth={i === 2 ? 1.5 : 1} />
            ))}
          </g>
        ))}
        {ending &&
          LINES.map(({ label }, i) => (
            <text key={label} x={x(ending.day) + 4} y={y(ending.values[i]) + 3.5} fill="var(--accent)">
              {label}
            </text>
          ))}
        {early > 0 && early < maxDay && (
          <g>
            <line x1={x(early)} x2={x(early)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--muted)" strokeDasharray="3 3" />
            <text x={x(early)} y={PAD.top - 6} textAnchor="middle" fill="var(--muted)">
              Due date
            </text>
          </g>
        )}
        {xTicks.map((tick) => (
          <text key={tick} x={x(tick * unitDays)} y={HEIGHT - PAD.bottom + 14} textAnchor="middle" fill="var(--muted)">
            {tick}
          </text>
        ))}
        <text x={(PAD.left + WIDTH - PAD.right) / 2} y={HEIGHT - 5} textAnchor="middle" fill="var(--muted)">
          {inWeeks ? "Weeks" : "Months"} since birth
        </text>
        <path d={path(points.map((p) => [x(p.ageDays), y(p.value)]))} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
        {points.map((p) => (
          <circle key={p.ageDays} cx={x(p.ageDays)} cy={y(p.value)} r={3.5} fill="var(--ink)" stroke="var(--paper)" strokeWidth={1.5} />
        ))}
        {points.map((p) => (
          <Tooltip
            key={p.ageDays}
            title={
              <>
                {weeksAndDays(p.ageDays)} old
                <br />
                {p.value} {unit} · {formatDate(p.at)}
              </>
            }
          >
            <circle cx={x(p.ageDays)} cy={y(p.value)} r={8} fill="transparent" />
          </Tooltip>
        ))}
      </svg>
      {measured.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No measurements in this age range yet.</p>
      ) : (
        <ul className="mt-2 max-h-40 divide-y divide-line overflow-y-auto text-sm">
          {measured.map((p) => (
            <li key={p.ageDays} className="flex justify-between gap-3 py-1.5">
              <span className="text-muted">{formatDate(p.at)}</span>
              <span>
                <span className="font-semibold">
                  {p.value} {unit}
                </span>
                {p.percentile && ` · ${p.percentile}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        {early > 0
          ? "Adjusted for an early birth: INTERGROWTH-21st preterm standards until 64 weeks from the start of pregnancy, then WHO standards by corrected age."
          : "WHO Child Growth Standards by age since birth."}
        {gestationalDays === null && " Add the gestational age at birth in Baby details to adjust for an early birth."} A guide only; your
        pediatrician can read the trend.
      </p>
    </div>
  );
}
