import { Link } from 'react-router-dom';
import { ACADEMIC_YEAR, COLLEGE_EMAIL } from '@/utils/constants';
import { S } from '@/utils/strings';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={`shell-footer ${styles.footer}`}>
      <p>
        {S.appName} · Faculty of Computers &amp; Information, Kafrelsheikh University ·{' '}
        {ACADEMIC_YEAR}
      </p>
      <nav aria-label="Footer" className={styles.links}>
        <a href={`mailto:${COLLEGE_EMAIL}`}>Contact: {COLLEGE_EMAIL}</a>
        <Link to="/about#privacy">Privacy</Link>
        <Link to="/about#accessibility">Accessibility</Link>
      </nav>
    </footer>
  );
}
