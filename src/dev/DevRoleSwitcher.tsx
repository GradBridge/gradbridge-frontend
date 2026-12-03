import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { roleHome } from '@/routes/paths';
import { USE_MOCK } from '@/utils/constants';
import styles from './DevRoleSwitcher.module.css';

const ACCOUNTS = [
  ['Student (leader)', 'student@fci.kfs.edu.eg'],
  ['Student (no team)', 'student2@fci.kfs.edu.eg'],
  ['Doctor', 'doctor@fci.kfs.edu.eg'],
  ['Company (verified)', 'company@nilehealth.example'],
  ['Company (unverified)', 'newco@example.com'],
  ['Admin', 'admin@fci.kfs.edu.eg'],
] as const;

/** DEV + mock only. Logs in as a demo account in one click; the real Login page is task 1.5. */
export function DevRoleSwitcher() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!import.meta.env.DEV || !USE_MOCK) return null;
  const go = async (email: string) => {
    await authApi.requestOtp(email);
    const u = await authApi.verifyOtp(email, '123456');
    login(u);
    navigate(roleHome(u.role));
    setOpen(false);
  };
  return (
    <div className={styles.box}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Dev: {user ? user.role : 'visitor'}
      </button>
      {open && (
        <ul className={styles.menu}>
          {ACCOUNTS.map(([label, email]) => (
            <li key={email}>
              <button type="button" onClick={() => void go(email)}>
                {label}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => void logout().then(() => navigate('/'))}>
              Log out (visitor)
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
