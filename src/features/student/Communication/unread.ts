import type { ChatMessage } from '@/types';

/** "New messages" are tracked per person and team in localStorage (the mock has no read receipts). */
const key = (userId: string, teamId: string) => `gradshark.chatSeen.${userId}.${teamId}`;

export function readSeen(userId: string, teamId: string): string | null {
  try {
    return localStorage.getItem(key(userId, teamId));
  } catch {
    return null;
  }
}
export function markSeen(userId: string, teamId: string, iso: string) {
  try {
    localStorage.setItem(key(userId, teamId), iso);
  } catch {
    /* storage unavailable: the count simply restarts next visit */
  }
}

/**
 * Messages from other people after the last time this person looked.
 * First ever visit: nothing is "new" yet, so the baseline is set to now.
 */
export function unreadSince(messages: ChatMessage[], userId: string, teamId: string): number {
  let seen = readSeen(userId, teamId);
  if (!seen) {
    seen = new Date().toISOString();
    markSeen(userId, teamId, seen);
  }
  return messages.filter((m) => m.authorId !== userId && m.sentAt > seen!).length;
}
