import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { paths } from '@/routes/paths';
import { communicationApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { unreadSince } from '@/utils/chatUnread';
import styles from '../Communication.module.css';

/** Chat / Q&A switch. Shows how many chat messages are new while you are on the Q&A page. */
export function CommunicationNav({ teamId, showUnread }: { teamId: string; showUnread: boolean }) {
  const { user } = useAuth();
  const chat = useQuery({
    queryKey: qk.chat(teamId),
    queryFn: () => communicationApi.listChat(teamId),
    enabled: showUnread && !!user,
  });
  const unread = showUnread && user && chat.data ? unreadSince(chat.data, user.id, teamId) : 0;
  return (
    <nav aria-label="Communication" className={styles.nav}>
      <NavLink to={paths.student.chat} className={styles.navLink}>
        Chat{unread > 0 && <span className={styles.newCount}> · {unread} new</span>}
      </NavLink>
      <NavLink to={paths.student.qa} className={styles.navLink}>
        Q&amp;A
      </NavLink>
    </nav>
  );
}
