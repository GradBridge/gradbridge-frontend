export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** "Sunday 11:00". */
export function slotLabel(m: { day: number; time: string }): string {
  return `${DAY_NAMES[m.day] ?? 'Day'} ${m.time}`;
}

/** The next date this weekly slot happens (today counts if the time has not passed yet). */
export function nextOccurrence(day: number, time: string, now = new Date()): Date {
  const [h, min] = time.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h || 0, min || 0, 0, 0);
  const diff = (day - now.getDay() + 7) % 7;
  d.setDate(d.getDate() + diff);
  if (d.getTime() < now.getTime()) d.setDate(d.getDate() + 7);
  return d;
}
