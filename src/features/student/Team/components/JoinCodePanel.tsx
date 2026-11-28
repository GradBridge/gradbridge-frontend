import { Copy, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, Switch } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import type { JoinCode } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../Team.module.css';

interface Props {
  joinCode: JoinCode;
  memberCount: number;
  busy: boolean;
  onToggle: (disabled: boolean) => void;
  onRenew: () => void;
}

/** Leader only: the code, its expiry, copy / renew / turn off. */
export function JoinCodePanel({ joinCode, memberCount, busy, onToggle, onRenew }: Props) {
  const toast = useToast();
  const expired = new Date(joinCode.expiresAt).getTime() < Date.now();
  const full = memberCount >= joinCode.maxSize;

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
      aria-labelledby="code-title"
      header={
        <h2 id="code-title" className={styles.cardTitle}>
          Join code
        </h2>
      }
    >
      <div className={styles.codeRow}>
        <p className={styles.code}>
          <span className="sr-only">Join code: {joinCode.code.split('').join(' ')}</span>
          <span aria-hidden="true">{joinCode.code}</span>
        </p>
        <span className={styles.badges}>
          {expired ? (
            <Badge tone="warning">Expired</Badge>
          ) : joinCode.disabled ? (
            <Badge tone="neutral">Turned off</Badge>
          ) : (
            <Badge tone="success">Active</Badge>
          )}
          {full && <Badge tone="info">Team is full</Badge>}
        </span>
      </div>
      <ul className={styles.facts}>
        <li>
          {expired ? 'Expired on' : 'Expires on'} {formatDate(joinCode.expiresAt)}
        </li>
        <li>
          {memberCount} of {joinCode.maxSize} members
        </li>
      </ul>
      <div className={styles.codeActions}>
        <Button leftIcon={<Copy size={18} aria-hidden="true" />} onClick={() => void copy()}>
          Copy code
        </Button>
        <Button leftIcon={<RefreshCw size={18} aria-hidden="true" />} onClick={onRenew}>
          Renew code
        </Button>
        <Switch
          label="Accept join requests with this code"
          description="Turn off to stop new requests without changing the code."
          checked={!joinCode.disabled}
          disabled={busy}
          onChange={(on) => onToggle(!on)}
        />
      </div>
    </Card>
  );
}
