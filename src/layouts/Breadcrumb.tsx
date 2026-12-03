import { Link, useMatches } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { roleHome } from '@/routes/paths';
import styles from './Breadcrumb.module.css';

const ROLE_LABEL: Record<string, string> = {
  student: 'Student',
  doctor: 'Doctor',
  company: 'Company',
  admin: 'Admin',
};

/** Role › page. The page comes from the route's `handle.title`. */
export function Breadcrumb() {
  const matches = useMatches();
  const { user } = useAuth();
  const title = [...matches]
    .reverse()
    .map((m) => (m.handle as { title?: string } | undefined)?.title)
    .find(Boolean);
  const last = matches[matches.length - 1];
  const segment = last?.pathname.split('/')[1];
  const section = segment && ROLE_LABEL[segment] ? ROLE_LABEL[segment] : null;
  if (!title) return null;
  return (
    <nav aria-label="Breadcrumb" className={styles.nav}>
      <ol className={styles.list}>
        {section && (
          <li>
            <Link to={roleHome(segment as 'student')} className={styles.link}>
              {section}
            </Link>
            <ChevronRight size={16} aria-hidden="true" className={styles.sep} />
          </li>
        )}
        {!section && user && (
          <li>
            <Link to={roleHome(user.role)} className={styles.link}>
              Home
            </Link>
            <ChevronRight size={16} aria-hidden="true" className={styles.sep} />
          </li>
        )}
        <li aria-current="page" className={styles.current}>
          {title}
        </li>
      </ol>
    </nav>
  );
}
