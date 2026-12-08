/**
 * Pure helpers for Corpus365 HR. Calendar days are ISO strings (YYYY-MM-DD)
 * so they never shift with the server's time zone.
 */

export const HR_TIME_ZONE = "Asia/Kolkata";

const DAY_MS = 86_400_000;

/** Today's calendar date in the organisation's time zone. */
export function todayIn(timeZone = HR_TIME_ZONE, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Wall-clock HH:MM of an instant in the organisation's time zone. */
export function timeIn(instant: Date, timeZone = HR_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instant);
}

export function isIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** Monday of the week containing `day`. */
export function weekStart(day: string): string {
  return addDays(day, -((weekday(day) + 6) % 7));
}

export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Working days in a range: weekly offs and holidays don't count. */
export function workingDays(from: string, to: string, weeklyOffs: readonly number[], holidays: ReadonlySet<string>): number {
  return daysBetween(from, to).filter((d) => !weeklyOffs.includes(weekday(d)) && !holidays.has(d)).length;
}

/** The UTC instant of a wall-clock time on a day in India (UTC+05:30, no DST). */
export function istInstant(day: string, hhmm: string): Date {
  return new Date(`${day}T${hhmm}:00+05:30`);
}

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** "7h 05m" */
export function formatMinutes(total: number): string {
  const m = Math.max(0, Math.round(total));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** "HH:MM" from a number of minutes; accepts "1:30", "1.5" and "90m" as input elsewhere. */
export function parseDuration(input: string): number | null {
  const s = input.trim().toLowerCase();
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{1,2}):([0-5]\d)$/))) return Number(m[1]) * 60 + Number(m[2]);
  if ((m = s.match(/^(\d{1,2}(?:\.\d{1,2})?)h?$/))) return Math.round(Number(m[1]) * 60);
  if ((m = s.match(/^(\d{1,4})m$/))) return Number(m[1]);
  if ((m = s.match(/^(\d{1,2})h\s*(\d{1,2})m$/))) return Number(m[1]) * 60 + Number(m[2]);
  return null;
}

export function shiftMinutes(start: string, end: string): number {
  const diff = minutesOf(end) - minutesOf(start);
  return diff > 0 ? diff : diff + 24 * 60;
}

export type DayStatus = "present" | "absent" | "weekend" | "holiday" | "leave" | "upcoming" | "not_joined";

/** How a day is shown on the attendance sheet. */
export function dayStatus(input: {
  day: string;
  today: string;
  weeklyOffs: readonly number[];
  holiday: boolean;
  onLeave: boolean;
  checkedIn: boolean;
  /** Date of joining: earlier days are not counted. */
  joined?: string;
}): DayStatus {
  if (input.checkedIn) return "present";
  if (input.joined && input.day < input.joined) return "not_joined";
  if (input.holiday) return "holiday";
  if (input.weeklyOffs.includes(weekday(input.day))) return "weekend";
  if (input.onLeave) return "leave";
  return input.day >= input.today ? "upcoming" : "absent";
}

/** Fills {{placeholders}} in a letter template; unknown ones are left visible. */
export function renderTemplate(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (whole, key: string) => values[key.toLowerCase()] ?? whole);
}

export const LETTER_PLACEHOLDERS = ["name", "employee_code", "designation", "department", "date_of_joining", "organisation", "today"] as const;

export function currentQuarter(day: string): string {
  const [y, m] = day.split("-").map(Number);
  return `${y}-Q${Math.ceil((m ?? 1) / 3)}`;
}

export function formatDay(day: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }): string {
  if (!day) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...opts }).format(new Date(`${day}T00:00:00Z`));
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
}

/** Order in which request detail fields are shown. jsonb does not keep key order, so it is fixed here. */
const DETAIL_ORDER = ["From", "To", "Departure", "Return", "Category", "Bill date"];

/** One-line summary of a travel or benefit request's details, with dates in readable form. */
export function requestDetailLine(details: Record<string, string>): string[] {
  const rank = (k: string) => { const i = DETAIL_ORDER.indexOf(k); return i === -1 ? DETAIL_ORDER.length : i; };
  return Object.entries(details)
    .filter(([, v]) => v)
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([k, v]) => `${k}: ${isIsoDay(v) ? formatDay(v) : v}`);
}
