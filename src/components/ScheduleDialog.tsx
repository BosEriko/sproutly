"use client";

import { useState } from "react";
import { Input } from "antd";
import dayjs from "dayjs";
import { dateKey } from "@/lib/dateKey";
import { MAX_DOCTOR, MAX_NOTES, MAX_PURPOSE, type ScheduleDetails } from "@/lib/schedule";
import { StickyDatePicker } from "./StickyDatePicker";
import { StickyModal } from "./StickyModal";

export function ScheduleDialog({
  open,
  title,
  initial,
  saving,
  error,
  onCancel,
  onSave,
}: {
  open: boolean;
  title: string;
  initial: ScheduleDetails;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (details: ScheduleDetails) => void;
}) {
  const [details, setDetails] = useState(initial);
  const [lastOpen, setLastOpen] = useState(open);

  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDetails(initial);
  }

  const set = (change: Partial<ScheduleDetails>) => setDetails((current) => ({ ...current, ...change }));

  return (
    <StickyModal
      open={open}
      title={title}
      color="var(--sticky-lavender)"
      tilt={0}
      okDisabled={!details.purpose.trim()}
      okLoading={saving}
      onCancel={onCancel}
      onOk={() => onSave(details)}
    >
      <div className="flex flex-col gap-3 pt-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Date</span>
          <StickyDatePicker
            format="ddd, MMM D, YYYY"
            allowClear={false}
            value={dayjs(details.date)}
            onChange={(value) => value && set({ date: dateKey(value.valueOf()) })}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">What for</span>
          <Input size="large" maxLength={MAX_PURPOSE} value={details.purpose} onChange={(e) => set({ purpose: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Doctor</span>
          <Input size="large" maxLength={MAX_DOCTOR} value={details.doctor} onChange={(e) => set({ doctor: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Notes</span>
          <Input.TextArea
            autoSize={{ minRows: 2, maxRows: 6 }}
            maxLength={MAX_NOTES}
            value={details.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </StickyModal>
  );
}
