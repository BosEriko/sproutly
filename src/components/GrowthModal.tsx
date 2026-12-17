"use client";

import { useEffect, useState } from "react";
import type { BabyProfile } from "@/lib/baby";
import { GROWTH_LABELS, type GrowthMetric } from "@/lib/growth";
import { subscribeProfileHistory } from "@/lib/profile";
import type { ProfileHistoryEntry } from "@/lib/profileHistory";
import { DinoLoader } from "./DinoLoader";
import { GrowthChart } from "./GrowthChart";
import { StickyModal } from "./StickyModal";

export function GrowthModal({
  open,
  metric,
  profile,
  now,
  onClose,
}: {
  open: boolean;
  metric: GrowthMetric;
  profile: BabyProfile;
  now: number;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<ProfileHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    return subscribeProfileHistory(setHistory, (e) => setError(e.message));
  }, [open]);

  return (
    <StickyModal open={open} title={GROWTH_LABELS[metric]} color="var(--paper)" tilt={0} showFooter={false} onCancel={onClose}>
      {error ? (
        <p className="text-danger">{error}</p>
      ) : history ? (
        <GrowthChart metric={metric} profile={profile} history={history} now={now} />
      ) : (
        <DinoLoader label="Finding measurements…" />
      )}
    </StickyModal>
  );
}
