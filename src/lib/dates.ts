import { getMessages, intlTag } from "@/i18n";

// Formatters follow the current language; built on demand because the language can change.
const fmt = (opts: Intl.DateTimeFormatOptions) => (iso: string) => new Intl.DateTimeFormat(intlTag(), opts).format(new Date(iso));

export const formatDateTime = fmt({ day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const formatDay = fmt({ day: "numeric", month: "long", year: "numeric" });
export const formatShort = fmt({ day: "numeric", month: "short" });

/** Value for <input type="datetime-local"> in the user's local time. */
export function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDatetimeLocal(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function nextChristmasDate(now = new Date()): Date {
  const xmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  return xmas.getTime() > now.getTime() ? xmas : new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

export function countdown(targetMs: number, nowMs: number): Countdown {
  const diff = Math.max(0, targetMs - nowMs);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
    done: diff === 0,
  };
}

export function relativeFromNow(iso: string, nowMs = Date.now()): string {
  const t = getMessages().dates;
  const mins = Math.round((nowMs - Date.parse(iso)) / 60_000);
  if (mins < 1) return t.justNow;
  if (mins < 60) return t.minutesAgo(mins);
  const hours = Math.round(mins / 60);
  if (hours < 24) return t.hoursAgo(hours);
  const days = Math.round(hours / 24);
  return days === 1 ? t.yesterday : t.daysAgo(days);
}
