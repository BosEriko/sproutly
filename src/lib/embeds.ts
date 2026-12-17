import { DIAPER_LABELS, isPoopSize, POOP_SIZE_LABELS, type DiaperKind } from "./diaper";
import { formatDateKey } from "./dateKey";

const DIAPER_TITLES: Record<DiaperKind, string> = {
  wet: "💧 Diaper change · Wet",
  dirty: "💩 Diaper change · Dirty",
};

const DIAPER_COLORS: Record<DiaperKind, number> = {
  wet: 0x9cc7e6,
  dirty: 0xc8a27a,
};

export function diaperEmbed(kind: DiaperKind, unix: number, size?: unknown) {
  return {
    title: DIAPER_TITLES[kind],
    color: DIAPER_COLORS[kind],
    fields: [
      { name: "Changed", value: `<t:${unix}:t> (<t:${unix}:R>)`, inline: true },
      { name: "Type", value: DIAPER_LABELS[kind], inline: true },
      ...(isPoopSize(size) ? [{ name: "Size", value: POOP_SIZE_LABELS[size], inline: true }] : []),
    ],
  };
}

export function vitaminsEmbed(date: string) {
  return {
    title: `💊 Vitamins · ${formatDateKey(date)}`,
    color: 0xffd9a8,
    fields: [{ name: "Taken", value: "Yes", inline: true }],
  };
}
