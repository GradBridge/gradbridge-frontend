import { Outlet } from 'react-router-dom';
import { Logo } from './Logo';
import { Footer } from './Footer';
import { S } from '@/utils/strings';
import styles from './AuthLayout.module.css';

/** Centered card layout for login and register. */
export function AuthLayout() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        {S.skipToMain}
      </a>
      <header className={styles.header}>
        <Logo />
      </header>
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
