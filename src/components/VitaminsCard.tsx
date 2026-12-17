"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { User } from "firebase/auth";
import { Button } from "antd";
import { Check, Pill, X } from "lucide-react";
import { dateKey, formatDateKey } from "@/lib/dateKey";
import { recentDayKeys, totalsByDay } from "@/lib/days";
import { setVitamins, subscribeVitamins } from "@/lib/vitamins";
import { DayChart } from "./DayChart";
import { HistoryItem, RecentCard } from "./History";
import { StickyModal } from "./StickyModal";
import { Trends } from "./Trends";

const ANSWERS = [
  { taken: true, label: "Yes", icon: Check, color: "var(--sticky-mint)", tilt: -0.6 },
  { taken: false, label: "No", icon: X, color: "var(--sticky-pink)", tilt: 0.6 },
];

export function VitaminsCard({ user, now }: { user: User; now: number }) {
  const [dates, setDates] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => subscribeVitamins(setDates, (e) => setError(e.message)), []);

  async function save(date: string, taken: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (taken !== isTaken(date)) await setVitamins(date, taken, user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
      setEditing(false);
    }
  }

  const isTaken = (date: string) => dates?.includes(date) ?? false;
  const today = dateKey(now);
  const doneToday = isTaken(today);
  const days = recentDayKeys(now);
  const label = (date: string) => (date === today ? "Today" : formatDateKey(date));

  return (
    <>
      <Button
        type="primary"
        size="large"
        block
        loading={busy}
        disabled={doneToday || dates === null}
        icon={doneToday ? <Check size={30} aria-hidden /> : <Pill size={30} aria-hidden />}
        onClick={() => save(today, true)}
        className="sticky h-24! -rotate-[0.6deg] font-hand text-4xl!"
        style={{ "--sticky": "var(--sticky-sun)" } as CSSProperties}
      >
        {doneToday ? "Vitamins taken today" : "Took vitamins"}
      </Button>

      <RecentCard
        tape="var(--tape-room)"
        color="var(--sticky-sun)"
        empty={dates === null ? "Loading…" : "No vitamins logged yet"}
        error={error}
        graph={
          <DayChart
            days={days}
            today={today}
            series={[{ label: "Vitamins", color: "var(--sticky-sun)", values: totalsByDay(dates ?? [], days, (d) => d) }]}
          />
        }
        trends={
          <Trends
            stats={[
              { label: "Today", value: doneToday ? "Yes" : "No" },
              { label: "Days taken", value: `${days.filter(isTaken).length}/${days.length}` },
              { label: "Last taken", value: dates?.[0] ? label(dates[0]).replace(/^\w+, /, "") : "—" },
            ]}
          />
        }
      >
        {dates === null
          ? []
          : [...days].reverse().map((date) => (
              <HistoryItem
                key={date}
                icon={isTaken(date) ? <Check size={15} /> : <X size={15} />}
                title={label(date)}
                meta={isTaken(date) ? "Yes" : "No"}
                color={isTaken(date) ? "var(--sticky-sun)" : "var(--line)"}
                label={`Vitamins ${label(date)}: ${isTaken(date) ? "yes" : "no"}`}
                onHold={() => {
                  setSelected(date);
                  setEditing(true);
                }}
              />
            ))}
      </RecentCard>

      <StickyModal
        open={editing}
        title={selected ? `Vitamins · ${label(selected)}` : ""}
        color="var(--sticky-sun)"
        showFooter={false}
        onCancel={() => setEditing(false)}
      >
        <div className="grid grid-cols-2 gap-3 pt-2">
          {ANSWERS.map(({ taken, label: answer, icon: Icon, color, tilt }) => (
            <Button
              key={answer}
              type="primary"
              size="large"
              disabled={busy}
              icon={<Icon size={22} aria-hidden />}
              onClick={() => selected && save(selected, taken)}
              className="sticky h-20! flex-col! gap-0.5! font-hand text-2xl!"
              style={{ "--sticky": color, rotate: `${tilt}deg` } as CSSProperties}
            >
              {answer}
            </Button>
          ))}
        </div>
      </StickyModal>
    </>
  );
}
