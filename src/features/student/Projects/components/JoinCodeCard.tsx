import { Copy } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import type { JoinCode } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../Projects.module.css';

/** The team's join code with its expiry date and team-size limit. */
export function JoinCodeCard({ joinCode }: { joinCode: JoinCode }) {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(joinCode.code);
      toast.success('Code copied', 'Share it with your teammates.');
    } catch {
      toast.error('Could not copy', 'Select the code and copy it by hand.');
    }
  };
  return (
    <Card
      as="section"
      aria-labelledby="join-code-title"
      header={
        <h2 id="join-code-title" className={styles.cardTitle}>
          Team join code
        </h2>
      }
    >
      <p className={styles.code}>
        <span className="sr-only">Join code: {joinCode.code.split('').join(' ')}</span>
        <span aria-hidden="true">{joinCode.code}</span>
      </p>
      <ul className={styles.facts}>
        <li>Expires on {formatDate(joinCode.expiresAt)}</li>
        <li>Up to {joinCode.maxSize} members per team</li>
        <li>The leader approves every join request</li>
      </ul>
      <Button leftIcon={<Copy size={18} aria-hidden="true" />} onClick={() => void copy()}>
        Copy code
      </Button>
    </Card>
  );
}
