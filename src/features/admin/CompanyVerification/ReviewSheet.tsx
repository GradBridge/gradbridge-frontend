import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Alert, Button, Checkbox, Sheet, Textarea } from '@/components/ui';
import { ConfirmDialog, StatusBadge } from '@/components/patterns';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/api';
import { isAppError, type CompanyRow } from '@/types';
import styles from './CompanyVerification.module.css';

/** The four things the college checks before it verifies a company. */
export const CHECKS = [
  'The work email uses the company’s own domain (not a free mail address).',
  'The registration number is valid and belongs to this company.',
  'The website exists and describes this company.',
  'Any job fairs listed were really attended by this company.',
] as const;

const domainMatches = (c: CompanyRow) =>
  c.workEmail.toLowerCase().endsWith(`@${c.domain.toLowerCase()}`);

export interface ReviewSheetProps {
  company: CompanyRow | null;
  onClose: () => void;
  /** Called after a decision was saved, so the page can refresh its lists. */
  onDecided: () => void;
}

export function ReviewSheet({ company, onClose, onDecided }: ReviewSheetProps) {
  return (
    <Sheet
      open={!!company}
      onClose={onClose}
      title={company ? `Review ${company.name}` : 'Review company'}
      description="Check the details below. The company is told the result."
    >
      {company && (
        <SheetBody key={company.id} company={company} onClose={onClose} onDecided={onDecided} />
      )}
    </Sheet>
  );
}

function SheetBody({
  company,
  onClose,
  onDecided,
}: {
  company: CompanyRow;
  onClose: () => void;
  onDecided: () => void;
}) {
  const toast = useToast();
  const [checked, setChecked] = useState<boolean[]>(CHECKS.map(() => false));
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const waiting = company.status === 'unverified';
  const allChecked = checked.every(Boolean);

  const verify = useMutation({
    mutationFn: () => adminApi.decideCompany(company.id, true),
    onSuccess: () => {
      toast.success(`${company.name} is verified. The company was notified.`);
      onDecided();
      onClose();
    },
    onError: (e) =>
      setError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.'),
  });

  return (
    <div className={styles.sheet}>
      <p className={styles.sheetStatus}>
        <StatusBadge kind="company" value={company.status} />
      </p>

      <dl className={styles.details}>
        <div>
          <dt>Contact</dt>
          <dd>{company.contactName || '—'}</dd>
        </div>
        <div>
          <dt>Work email</dt>
          <dd className={styles.wrap}>{company.workEmail}</dd>
        </div>
        <div>
          <dt>Domain</dt>
          <dd>{company.domain}</dd>
        </div>
        <div>
          <dt>Registration number</dt>
          <dd>{company.registrationNumber}</dd>
        </div>
        <div>
          <dt>Website</dt>
          <dd className={styles.wrap}>
            <a href={company.website} target="_blank" rel="noopener noreferrer">
              {company.website}
              <ExternalLink size={14} aria-hidden="true" />{' '}
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </dd>
        </div>
        <div>
          <dt>Job fairs attended</dt>
          <dd>
            {company.jobFairs.length > 0 ? (
              <ul className={styles.fairs}>
                {company.jobFairs.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            ) : (
              'None listed'
            )}
          </dd>
        </div>
      </dl>

      {!domainMatches(company) && (
        <Alert tone="warning" title="The email does not match the domain">
          The work email is not on {company.domain}. Look at this check closely.
        </Alert>
      )}

      {waiting ? (
        <>
          <fieldset className={styles.checklist}>
            <legend>Checklist: tick each check you completed</legend>
            {CHECKS.map((label, i) => (
              <Checkbox
                key={label}
                label={label}
                checked={checked[i]}
                onChange={(e) =>
                  setChecked((cur) => cur.map((v, j) => (j === i ? e.target.checked : v)))
                }
              />
            ))}
          </fieldset>
          {!allChecked && (
            <p className="caption">
              Verify turns on when all four checks are ticked. If something does not check out,
              reject the company and say why.
            </p>
          )}
          {error && (
            <Alert tone="error" title="Could not finish">
              {error}
            </Alert>
          )}
          <div className={styles.actions}>
            <Button
              variant="primary"
              onClick={() => {
                setError(null);
                verify.mutate();
              }}
              disabled={!allChecked}
              loading={verify.isPending}
            >
              Verify company
            </Button>
            <Button onClick={() => setRejecting(true)}>Reject company</Button>
          </div>
        </>
      ) : (
        <Alert
          tone="info"
          title={company.status === 'verified' ? 'Already verified' : 'Already rejected'}
        >
          {company.status === 'verified'
            ? 'This company can show interest in projects and post challenges.'
            : 'The company can fix its details and send them again for review.'}
        </Alert>
      )}

      <ConfirmDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={`Reject ${company.name}?`}
        description="The company gets your reason and can fix its details and send them again."
        confirmLabel="Reject company"
        confirmDisabled={reason.trim().length < 3}
        onConfirm={async () => {
          await adminApi.decideCompany(company.id, false, reason.trim());
          toast.success(`${company.name} was rejected. The company was notified.`);
          onDecided();
          onClose();
        }}
      >
        <Textarea
          label="Reason for the company"
          hint="Say what to fix, for example “The registration number could not be found.”"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </ConfirmDialog>
    </div>
  );
}
