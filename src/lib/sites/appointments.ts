/** Pure Appointments helpers shared by the dashboard panel, booking page and tests. Booking rules themselves live in the database (appointments_open_slots / appointments_book). */
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type HoursRow = { weekday: number; start_time: string; end_time: string };

const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };

/** Returns a reason when a set of weekly hours can't be saved, else null. */
export const hoursProblem = (rows: HoursRow[]): string | null => {
  for (const r of rows) if (mins(r.end_time) <= mins(r.start_time)) return `${WEEKDAYS[r.weekday]}: closing time must be after opening time`;
  for (let d = 0; d < 7; d++) {
    const day = rows.filter((r) => r.weekday === d).sort((a, b) => mins(a.start_time) - mins(b.start_time));
    for (let i = 1; i < day.length; i++) if (mins(day[i].start_time) < mins(day[i - 1].end_time)) return `${WEEKDAYS[d]}: hours overlap`;
  }
  return null;
};

export const formatDuration = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`);

export const formatSlot = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone });

export const formatWhen = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" });

/** Next `n` calendar days (YYYY-MM-DD) in the business's time zone, starting today. */
export const nextDays = (n: number, timeZone: string, from = new Date()) => {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(from.getTime() + i * 86400000);
    out.push(d.toLocaleDateString("en-CA", { timeZone }));
  }
  return [...new Set(out)];
};

export const APPOINTMENT_STATUS: Record<string, string> = { booked: "Booked", completed: "Completed", cancelled: "Cancelled", no_show: "No-show" };
