"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { User } from "firebase/auth";
import { Button } from "antd";
import { CalendarPlus, Check, Stethoscope } from "lucide-react";
import { dateKey } from "@/lib/dateKey";
import { daysFromLabel, splitSchedules, type Schedule, type ScheduleDetails } from "@/lib/schedule";
import { addSchedule, deleteSchedule, subscribeSchedules, updateSchedule } from "@/lib/schedules";
import { DinoLoader } from "./DinoLoader";
import { EntryMenu } from "./EntryMenu";
import { HoldHint, HoldRow } from "./HoldRow";
import { ScheduleDialog } from "./ScheduleDialog";

function formatDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function ScheduleCard({ user, now }: { user: User; now: number }) {
  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Schedule | null>(null);
  const [mode, setMode] = useState<"add" | "menu" | "edit" | null>(null);

  useEffect(() => subscribeSchedules(setSchedules, (e) => setError(e.message)), []);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      throw e;
    } finally {
      setBusy(false);
    }
  }

  const close = () => {
    setMode(null);
    setSelected(null);
  };

  const today = dateKey(now);
  const { upcoming, done } = splitSchedules(schedules ?? [], today);
  const blank: ScheduleDetails = { date: today, purpose: "", doctor: "", notes: "" };
  const sections = [
    { title: "Upcoming", items: upcoming, color: "var(--sticky-lavender)", empty: "Nothing coming up" },
    { title: "Done", items: done, color: "var(--sticky-mint)", empty: "Nothing done yet" },
  ];

  return (
    <>
      <Button
        type="primary"
        size="large"
        block
        icon={<CalendarPlus size={30} aria-hidden />}
        onClick={() => {
          setError(null);
          setMode("add");
        }}
        className="sticky h-24! rotate-[0.6deg] font-hand text-4xl!"
        style={{ "--sticky": "var(--sticky-lavender)" } as CSSProperties}
      >
        Add schedule
      </Button>

      {error && mode === null && <p className="text-sm text-danger">{error}</p>}

      {schedules === null ? (
        !error && <DinoLoader label="Finding schedules…" />
      ) : (
        sections.map(({ title, items, color, empty }, i) => (
          <section key={title} className="paper rounded-sm px-5 pt-7 pb-4" style={{ rotate: `${i % 2 === 0 ? -0.4 : 0.4}deg` }}>
            <span className="tape" style={{ background: color }} />
            <h2 className="font-hand text-3xl leading-none font-bold">{title}</h2>
            {items.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{empty}</p>
            ) : (
              <>
                <ul className="mt-2 divide-y divide-line">
                  {items.map((s) => (
                    <HoldRow
                      key={s.id}
                      label={`${s.purpose}, ${formatDate(s.date)}`}
                      color={color}
                      className="py-3 text-sm"
                      onHold={() => {
                        setSelected(s);
                        setError(null);
                        setMode("menu");
                      }}
                    >
                      <span className="flex w-full min-w-0 flex-col gap-1">
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-muted">{formatDate(s.date)}</span>
                          <span className="flex shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold" style={{ background: color }}>
                            {s.date < today && <Check size={12} aria-hidden />}
                            {daysFromLabel(s.date, today)}
                          </span>
                        </span>
                        <span className="text-base font-semibold">{s.purpose}</span>
                        {s.doctor && (
                          <span className="flex items-center gap-1.5">
                            <Stethoscope size={14} aria-hidden className="shrink-0 text-muted" />
                            {s.doctor}
                          </span>
                        )}
                        {s.notes && <span className="whitespace-pre-line text-muted">{s.notes}</span>}
                      </span>
                    </HoldRow>
                  ))}
                </ul>
                <div className="mt-2">
                  <HoldHint />
                </div>
              </>
            )}
          </section>
        ))
      )}

      <ScheduleDialog
        open={mode === "add" || mode === "edit"}
        title={mode === "edit" ? "Edit schedule" : "Add schedule"}
        initial={mode === "edit" && selected ? selected : blank}
        saving={busy}
        error={error}
        onCancel={close}
        onSave={({ date, purpose, doctor, notes }) => {
          const details = { date, purpose, doctor, notes };
          run(() => (mode === "edit" && selected ? updateSchedule(selected.id, details, user) : addSchedule(details, user)))
            .then(close)
            .catch(() => {});
        }}
      />

      <EntryMenu
        open={mode === "menu"}
        title={selected?.purpose ?? ""}
        deleteText="Delete this schedule?"
        onClose={close}
        onEdit={() => setMode("edit")}
        onDelete={() => (selected ? run(() => deleteSchedule(selected.id, user)) : Promise.resolve())}
      />
    </>
  );
}
