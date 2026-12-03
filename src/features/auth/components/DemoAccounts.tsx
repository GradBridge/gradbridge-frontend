import { Button, Card } from '@/components/ui';
import { USE_MOCK } from '@/utils/constants';
import styles from './DemoAccounts.module.css';

const ACCOUNTS = [
  { role: 'Student (team leader)', email: 'student@fci.kfs.edu.eg' },
  { role: 'Student (no team yet)', email: 'student2@fci.kfs.edu.eg' },
  { role: 'Doctor', email: 'doctor@fci.kfs.edu.eg' },
  { role: 'Company (verified)', email: 'company@nilehealth.example' },
  { role: 'Company (unverified)', email: 'newco@example.com' },
  { role: 'Admin', email: 'admin@fci.kfs.edu.eg' },
] as const;

/** Mock mode only. Fills the email field; the code is always 123456. */
export function DemoAccounts({ onPick }: { onPick: (email: string) => void }) {
  if (!USE_MOCK) return null;
  return (
    <Card header="Demo accounts" className={styles.card}>
      <p className="caption">Mock mode only. Pick an account, then use the code 123456.</p>
      <ul className={styles.list}>
        {ACCOUNTS.map((a) => (
          <li key={a.email} className={styles.row}>
            <span>
              <strong>{a.role}</strong>
              <br />
              <span className="caption">{a.email}</span>
            </span>
            <Button
              onClick={() => onPick(a.email)}
              aria-label={`Use ${a.role} account: ${a.email}`}
            >
              Use
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
