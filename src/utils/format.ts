import { format, formatDistanceToNowStrict, differenceInCalendarDays } from 'date-fns';

export const formatDate = (iso: string) => format(new Date(iso), 'd MMM yyyy');
export const formatDateTime = (iso: string) => format(new Date(iso), 'd MMM yyyy, HH:mm');
export const formatTime = (iso: string) => format(new Date(iso), 'HH:mm');
export const timeAgo = (iso: string) => `${formatDistanceToNowStrict(new Date(iso))} ago`;
export const daysLeft = (iso: string, now = new Date()) =>
  differenceInCalendarDays(new Date(iso), now);
