import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';
import { S } from '@/utils/strings';
import styles from './Logo.module.css';

export function Logo({ compact = false, to = paths.home }: { compact?: boolean; to?: string }) {
  return (
    <Link to={to} className={styles.logo} aria-label={`${S.appName} home`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <rect width="32" height="32" rx="8" fill="var(--brand)" />
        <path d="M6 22 L16 8 L26 22 Z" fill="var(--teal)" />
        <path d="M11 22 L16 15 L21 22 Z" fill="var(--surface)" />
      </svg>
      {!compact && <span className={styles.text}>{S.appName}</span>}
    </Link>
  );
}
