import { format } from 'date-fns';

/** The next time a weekly meeting (day 0 = Sunday … 6 = Saturday, time "HH:mm") happens, counted from `now`. */
export function nextMeetingDate(m: { day: number; time: string }, now = new Date()): Date {
  const [h, min] = m.time.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h || 0, min || 0, 0, 0);
  d.setDate(d.getDate() + ((m.day - now.getDay() + 7) % 7));
  if (d.getTime() < now.getTime()) d.setDate(d.getDate() + 7);
  return d;
}

/** "Sunday 29 Nov, 11:00" */
export const formatMeeting = (d: Date) => format(d, 'EEEE d MMM, HH:mm');
