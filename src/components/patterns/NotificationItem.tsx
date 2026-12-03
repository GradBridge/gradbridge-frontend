import { Link } from 'react-router-dom';
import {
  Bell,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Inbox,
  CalendarDays,
  Users,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import type { Notification } from '@/types';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';
import styles from './NotificationItem.module.css';

const ICON = {
  project: FolderKanban,
  team: Users,
  request: Inbox,
  report: FileText,
  review: ClipboardCheck,
  event: CalendarDays,
  system: Bell,
} as const;

export interface NotificationItemProps {
  notification: Notification;
  onToggleRead: (id: string, read: boolean) => void;
  busy?: boolean;
  /** Called when the person follows the link (typically marks it read). */
  onOpen?: (n: Notification) => void;
}

/** One row: icon, title (a link to the related screen), body, age, unread marker written as text. */
export function NotificationItem({
  notification: n,
  onToggleRead,
  busy,
  onOpen,
}: NotificationItemProps) {
  const Icon = ICON[n.type];
  return (
    <li className={cn(styles.item, !n.read && styles.unread)}>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={20} />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>
          <Link to={n.link} onClick={() => onOpen?.(n)}>
            {n.title}
          </Link>
          {!n.read && (
            <Badge tone="info" icon={null} className={styles.flag}>
              Unread
            </Badge>
          )}
        </p>
        <p className={styles.body}>{n.body}</p>
        <p className={styles.time}>{timeAgo(n.createdAt)}</p>
      </div>
      <Button
        variant="tertiary"
        disabled={busy}
        onClick={() => onToggleRead(n.id, !n.read)}
        aria-label={`${n.read ? 'Mark as unread' : 'Mark as read'}: ${n.title}`}
      >
        {n.read ? 'Mark as unread' : 'Mark as read'}
      </Button>
    </li>
  );
}
