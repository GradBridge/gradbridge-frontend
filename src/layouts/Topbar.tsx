import { Link, useNavigate } from 'react-router-dom';
import { Bell, Menu } from 'lucide-react';
import { Avatar, Button, Dropdown, buttonStyles } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { paths } from '@/routes/paths';
import { AccessibilityMenu } from './AccessibilityMenu';
import { Breadcrumb } from './Breadcrumb';
import { Logo } from './Logo';
import styles from './Topbar.module.css';

export function Topbar({ onOpenMenu, menuOpen }: { onOpenMenu: () => void; menuOpen: boolean }) {
  const { user, logout } = useAuth();
  const unread = useUnreadCount();
  const navigate = useNavigate();
  return (
    <header className={`shell-topbar ${styles.topbar}`}>
      <div className={`show-mobile-only ${styles.menuGroup}`}>
        <Button
          iconOnly
          variant="tertiary"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          onClick={onOpenMenu}
        >
          <Menu size={22} aria-hidden="true" />
        </Button>
        <Logo compact />
      </div>
      <div className={`hide-mobile ${styles.crumb}`}>
        <Breadcrumb />
      </div>
      <div className={styles.actions}>
        <AccessibilityMenu />
        {user ? (
          <>
            <Link
              to={paths.notifications}
              className={`${buttonStyles('tertiary', 'md', { iconOnly: true })} ${styles.bell}`}
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            >
              <Bell size={22} aria-hidden="true" />
              {unread > 0 && (
                <span className={styles.count} aria-hidden="true">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>
            <Dropdown
              label={`Account menu for ${user.name}`}
              trigger={<Avatar name={user.name} size="sm" decorative />}
              items={[
                {
                  id: 'settings',
                  label: 'Profile & settings',
                  onSelect: () => navigate(paths.settings),
                },
                { id: 'logout', label: 'Log out', danger: true, onSelect: () => void logout() },
              ]}
            />
          </>
        ) : (
          <Link to={paths.login} className={buttonStyles('primary')}>
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}
