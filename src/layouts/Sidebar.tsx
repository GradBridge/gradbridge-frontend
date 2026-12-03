import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { cn } from '@/utils/cn';
import { Logo } from './Logo';
import { SIDEBAR, isItemActive, type NavItem } from './sidebarConfig';
import styles from './Sidebar.module.css';

export interface SidebarProps {
  /** Rendered inside the mobile drawer: always shows full labels. */
  inDrawer?: boolean;
  onNavigate?: () => void;
}

function Item({
  item,
  siblings,
  rail,
  unread,
  chatUnread,
  onNavigate,
  onLogout,
}: {
  item: NavItem;
  siblings: NavItem[];
  rail: boolean;
  unread: number;
  chatUnread: number;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  const { pathname, hash } = useLocation();
  const Icon = item.icon;
  const active = isItemActive(item, siblings, pathname, hash);
  const count = item.badge === 'notifications' ? unread : item.badge === 'chat' ? chatUnread : 0;
  const label = count > 0 ? `${item.label}, ${count} unread` : item.label;
  const content = (
    <>
      <Icon size={20} aria-hidden="true" className={styles.icon} />
      <span className={cn(styles.label, rail && styles.railLabel)}>{item.label}</span>
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
      {count > 0 && <span className="sr-only">{`, ${count} unread`}</span>}
    </>
  );
  const common = {
    className: cn(styles.item, active && styles.active),
    title: rail ? label : undefined,
    'aria-label': rail ? label : undefined,
  };
  if (item.action === 'logout') {
    return (
      <button type="button" {...common} onClick={onLogout}>
        {content}
      </button>
    );
  }
  return (
    <Link to={item.to!} {...common} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
      {content}
    </Link>
  );
}

/** Role-driven navigation (config in sidebarConfig.ts). Full labels on desktop, icon rail on tablet. */
export function Sidebar({ inDrawer = false, onNavigate }: SidebarProps) {
  const { role, logout } = useAuth();
  const unread = useUnreadCount();
  const chatUnread = useChatUnread();
  const isTablet = useMediaQuery('(min-width: 600px) and (max-width: 1023px)');
  const rail = isTablet && !inDrawer;
  const cfg = SIDEBAR[role];
  const all = [...cfg.main.flatMap((g) => g.items), ...cfg.footer];
  const handleLogout = () => {
    onNavigate?.();
    void logout();
  };

  return (
    <div className={cn(styles.sidebar, rail && styles.rail)}>
      <div className={styles.brand}>
        <Logo compact={rail} />
      </div>
      <nav aria-label="Main" className={styles.nav}>
        {cfg.main.map((g) => (
          <div
            key={g.id}
            role={g.label ? 'group' : undefined}
            aria-labelledby={g.label ? `nav-${g.id}` : undefined}
            className={styles.group}
          >
            {g.label && (
              <p id={`nav-${g.id}`} className={cn(styles.groupLabel, rail && styles.railHidden)}>
                {g.label}
              </p>
            )}
            {g.items.map((it) => (
              <Item
                key={it.id}
                item={it}
                siblings={all}
                rail={rail}
                unread={unread}
                chatUnread={chatUnread}
                onNavigate={onNavigate}
                onLogout={handleLogout}
              />
            ))}
          </div>
        ))}
      </nav>
      {cfg.footer.length > 0 && (
        <nav aria-label="Account" className={cn(styles.nav, styles.footerNav)}>
          {cfg.footer.map((it) => (
            <Item
              key={it.id}
              item={it}
              siblings={all}
              rail={rail}
              unread={unread}
              chatUnread={chatUnread}
              onNavigate={onNavigate}
              onLogout={handleLogout}
            />
          ))}
        </nav>
      )}
    </div>
  );
}
