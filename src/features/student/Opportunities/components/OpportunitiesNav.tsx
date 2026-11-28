import { NavLink } from 'react-router-dom';
import { paths } from '@/routes/paths';
import styles from '../Opportunities.module.css';

export function OpportunitiesNav() {
  return (
    <nav aria-label="Opportunities" className={styles.nav}>
      <NavLink to={paths.student.interest} className={styles.navLink}>
        Company interest
      </NavLink>
      <NavLink to={paths.student.studentChallenges} className={styles.navLink}>
        Open challenges
      </NavLink>
    </nav>
  );
}
