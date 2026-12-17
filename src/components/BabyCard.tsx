"use client";

import { useState, type CSSProperties } from "react";
import { Button, Tooltip } from "antd";
import { Baby, Cake, Hourglass, Milk, Pencil, Ruler, Weight, type LucideIcon } from "lucide-react";
import { ageInDays, ageLabel, weeksAndDays, type BabyProfile } from "@/lib/baby";
import { GROWTH_LABELS, type GrowthMetric } from "@/lib/growth";
import { GrowthModal } from "./GrowthModal";

function formatBirthday(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export function BabyCard({
  profile,
  now,
  mlPerFeed,
  feedGap,
  onEdit,
}: {
  profile: BabyProfile | null;
  now: number;
  mlPerFeed: number | null;
  feedGap: string | null;
  onEdit: () => void;
}) {
  const [metric, setMetric] = useState<GrowthMetric>("weightKg");
  const [charting, setCharting] = useState(false);

  if (!profile) {
    return (
      <div className="paper rotate-[0.6deg] rounded-sm px-5 pt-7 pb-5 text-center">
        <span className="tape" style={{ background: "var(--tape-neutral)" }} />
        <p className="mb-3 text-muted">Add your baby&apos;s name, birthday, weight, height and head circumference.</p>
        <Button icon={<Baby size={16} aria-hidden />} onClick={onEdit}>
          Add baby details
        </Button>
      </div>
    );
  }

  const ageDays = profile.birthday ? ageInDays(profile.birthday, new Date(now)) : -1;
  const growth = [
    profile.weightKg !== null && { icon: Weight, label: "Weight", value: profile.weightKg, unit: "kg", metric: "weightKg", color: "var(--sticky-blue)" },
    profile.heightCm !== null && { icon: Ruler, label: "Height", value: profile.heightCm, unit: "cm", metric: "heightCm", color: "var(--sticky-yellow)" },
    profile.headCm !== null && { icon: Baby, label: "Head", value: profile.headCm, unit: "cm", metric: "headCm", color: "var(--sticky-lavender)" },
  ].filter(Boolean) as { icon: LucideIcon; label: string; value: number; unit: string; metric: GrowthMetric; color: string }[];
  const feeding = [
    mlPerFeed !== null && { icon: Milk, text: `${mlPerFeed} ml/feed`, tooltip: "Average per feed, last 7 days" },
    feedGap !== null && { icon: Hourglass, text: `every ${feedGap}`, tooltip: "Usual time between feeds, last 7 days" },
  ].filter(Boolean) as { icon: LucideIcon; text: string; tooltip: string }[];

  return (
    <div className="paper rotate-[0.6deg] rounded-sm px-5 pt-7 pb-4">
      <span className="tape" style={{ background: "var(--tape-neutral)" }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-hand text-4xl leading-tight font-bold">{profile.name}</h2>
          {profile.birthday && <p className="text-muted">{ageLabel(profile.birthday, new Date(now))}</p>}
        </div>
        <Button type="text" shape="circle" aria-label="Edit baby details" icon={<Pencil size={16} aria-hidden />} onClick={onEdit} />
      </div>
      {profile.birthday && (
        <p className="mt-1 flex items-center gap-1.5 text-sm">
          <Cake size={14} aria-hidden className="text-muted" />
          {formatBirthday(profile.birthday)}
          {ageDays >= 0 && <span className="text-muted">· {weeksAndDays(ageDays)}</span>}
        </p>
      )}
      {growth.length > 0 && (
        <ul className="mt-4 grid auto-cols-fr grid-flow-col gap-3">
          {growth.map(({ icon: Icon, label, value, unit, metric: chart, color }, i) => (
            <li key={chart} style={{ rotate: `${i % 2 === 0 ? -1.5 : 1.2}deg` }}>
              <Button
                type="primary"
                block
                aria-label={`${GROWTH_LABELS[chart]}: ${value} ${unit}. Show growth chart`}
                onClick={() => {
                  setMetric(chart);
                  setCharting(true);
                }}
                className="sticky h-20! flex-col! gap-0.5! px-1!"
                style={{ "--sticky": color } as CSSProperties}
              >
                <span className="flex items-center gap-1 text-xs opacity-70">
                  <Icon size={13} aria-hidden />
                  {label}
                </span>
                <span className="font-hand text-3xl leading-none font-bold">
                  {value}
                  <span className="ml-1 text-lg">{unit}</span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {feeding.length > 0 && (
        <ul className="mt-4 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px] text-muted">
          {feeding.map(({ icon: Icon, text, tooltip }) => (
            <Tooltip key={text} title={tooltip}>
              <li className="flex items-center gap-1.5 whitespace-nowrap" aria-label={`${tooltip}: ${text}`}>
                <Icon size={14} aria-hidden />
                {text}
              </li>
            </Tooltip>
          ))}
        </ul>
      )}
      <GrowthModal open={charting} metric={metric} profile={profile} now={now} onClose={() => setCharting(false)} />
    </div>
  );
}
