/** Maribor local time. Slovenia's zone id is Europe/Ljubljana. */
export const TIMEZONE = "Europe/Ljubljana";

export const BUSINESS_OPEN_HOUR = 8;
export const BUSINESS_CLOSE_HOUR = 18;
export const CALENDAR_START_HOUR = 7;
export const CALENDAR_END_HOUR = 19;

function zonedParts(date: Date, options: Intl.DateTimeFormatOptions) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    hourCycle: "h23",
    ...options,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return map;
}

/** Offset of TIMEZONE at `date`, in milliseconds (positive when TZ is ahead of UTC). */
function tzOffsetMs(date: Date): number {
  const map = zonedParts(date, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second)
  );
  return asUtc - date.getTime();
}

export function todayKey(now = new Date()): string {
  const map = zonedParts(now, { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${map.year}-${map.month}-${map.day}`;
}

export function toDateKey(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return todayKey(date);
}

export function formatClock(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  const map = zonedParts(date, { hour: "2-digit", minute: "2-digit" });
  return `${map.hour}:${map.minute}`;
}

export function formatDayHeading(dateKey: string): { weekday: string; day: string; month: string } {
  const date = zonedLocalToUtc(dateKey, "12:00");
  const map = zonedParts(date, { weekday: "short", day: "numeric", month: "short" });
  return { weekday: map.weekday, day: map.day, month: map.month };
}

export function formatDateLong(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(date);
}

export function formatRange(startsAt: string, endsAt: string): string {
  const startKey = toDateKey(startsAt);
  const endKey = toDateKey(endsAt);
  if (startKey === endKey) {
    return `${formatDateLong(startsAt)} · ${formatClock(startsAt)}–${formatClock(endsAt)}`;
  }
  return `${formatDateTime(startsAt)} → ${formatDateTime(endsAt)}`;
}

export function minutesBetween(startsAt: string, endsAt: string): number {
  return Math.max(0, Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** Monday of the week containing `dateKey` (YYYY-MM-DD). */
export function startOfWeek(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = Date.UTC(year, month - 1, day);
  const dow = new Date(utc).getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(dateKey, diff);
}

export function addDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

export function addMinutesToIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function weekKeys(mondayKey: string, count = 7): string[] {
  return Array.from({ length: count }, (_, i) => addDays(mondayKey, i));
}

export function zonedLocalToUtc(dateKey: string, time: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const first = new Date(utcGuess);
  const offset = tzOffsetMs(first);
  const result = new Date(utcGuess - offset);
  const corrected = tzOffsetMs(result);
  if (corrected !== offset) {
    return new Date(utcGuess - corrected);
  }
  return result;
}

export function toDateTimeLocalValue(iso: string): string {
  return `${toDateKey(iso)}T${formatClock(iso)}`;
}

export function fromDateTimeLocalValue(value: string): string {
  const [date, time] = value.split("T");
  const clock = time.length === 5 ? time : time.slice(0, 5);
  return zonedLocalToUtc(date, clock).toISOString();
}

export function clockFromMinutes(total: number): string {
  const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function snapMinutes(minutes: number, step = 30): number {
  return Math.round(minutes / step) * step;
}

export function nowClockParts(now = new Date()): { dateKey: string; minutes: number } {
  const map = zonedParts(now, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    minutes: Number(map.hour) * 60 + Number(map.minute),
  };
}

export type DayCoverage = "open" | "closed" | "blocked" | "full";

type CoverageRange = { startsAt: string; endsAt: string };

/** Whether business hours 08:00–18:00 are fully covered by appointments and/or blocks. */
export function dayCoverage(
  dateKey: string,
  appointments: CoverageRange[],
  blocked: CoverageRange[]
): DayCoverage {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0) return "closed";

  const dayStart = zonedLocalToUtc(dateKey, clockFromMinutes(BUSINESS_OPEN_HOUR * 60)).getTime();
  const dayEnd = zonedLocalToUtc(dateKey, clockFromMinutes(BUSINESS_CLOSE_HOUR * 60)).getTime();
  const step = 15 * 60_000;
  const slots = Math.round((dayEnd - dayStart) / step);
  const covered = new Array<boolean>(slots).fill(false);
  let blockCovered = 0;
  let apptCovered = 0;

  function mark(startIso: string, endIso: string, kind: "block" | "appt") {
    const start = Math.max(new Date(startIso).getTime(), dayStart);
    const end = Math.min(new Date(endIso).getTime(), dayEnd);
    if (end <= start) return;
    for (let t = start; t < end; t += step) {
      const index = Math.floor((t - dayStart) / step);
      if (index < 0 || index >= slots || covered[index]) continue;
      covered[index] = true;
      if (kind === "block") blockCovered += 1;
      else apptCovered += 1;
    }
  }

  for (const row of blocked) mark(row.startsAt, row.endsAt, "block");
  for (const row of appointments) mark(row.startsAt, row.endsAt, "appt");

  if (!covered.every(Boolean)) return "open";
  if (blockCovered >= apptCovered) return "blocked";
  return "full";
}
