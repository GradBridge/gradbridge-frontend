import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { communicationApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { CHAT_SEEN_EVENT, unreadSince } from '@/utils/chatUnread';
import { useAuth } from './useAuth';

/**
 * Messages from teammates since the student last opened the chat (0 for everyone else).
 * Shares the Chat page's query, so there is one request; refreshes every 30 s and when the chat is read.
 */
export function useChatUnread(): number {
  const { user, role } = useAuth();
  const [, tick] = useState(0);
  const ws = useQuery({
    queryKey: [...qk.workspace, user?.id],
    queryFn: () => teamsApi.getMyWorkspace(),
    enabled: role === 'student',
  });
  const teamId = ws.data?.membership === 'active' ? ws.data.team?.id : undefined;
  const chat = useQuery({
    queryKey: qk.chat(teamId ?? ''),
    queryFn: () => communicationApi.listChat(teamId!),
    enabled: !!teamId,
    refetchInterval: 30_000,
  });
  useEffect(() => {
    const on = () => tick((n) => n + 1);
    window.addEventListener(CHAT_SEEN_EVENT, on);
    return () => window.removeEventListener(CHAT_SEEN_EVENT, on);
  }, []);
  if (!user || !teamId || !chat.data) return 0;
  return unreadSince(chat.data, user.id, teamId);
}
