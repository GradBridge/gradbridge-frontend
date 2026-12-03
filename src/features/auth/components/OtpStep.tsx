import { useEffect, useRef, useState, type ClipboardEvent } from 'react';
import { Alert, Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { authApi } from '@/services/api';
import { isAppError, type SessionUser } from '@/types';
import { DEMO_OTP, USE_MOCK } from '@/utils/constants';
import styles from './OtpStep.module.css';

const COOLDOWN = 30;
const LENGTH = 6;

export interface OtpStepProps {
  email: string;
  /** Minutes until the code expires (shown as text). */
  expiresInMinutes?: number;
  /** Go back and change the email. The email the person typed is kept. */
  onChangeEmail: () => void;
  onVerified: (user: SessionUser) => void;
}

/** Step 2 of login and register: 6-digit code, paste, resend cooldown, attempts, accessible errors. */
export function OtpStep({ email, expiresInMinutes = 10, onChangeEmail, onVerified }: OtpStepProps) {
  const { login } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(COOLDOWN);
  const [resending, setResending] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const setDigits = (raw: string) => {
    setCode(raw.replace(/\D/g, '').slice(0, LENGTH));
    if (error) setError(null);
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setDigits(e.clipboardData.getData('text'));
  };

  const verify = async () => {
    if (code.length !== LENGTH) {
      setError(`Enter the ${LENGTH}-digit code from your email.`);
      input.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const user = await authApi.verifyOtp(email, code);
      login(user);
      onVerified(user);
    } catch (e) {
      const err = isAppError(e) ? e : null;
      setError(err?.message ?? 'We could not check the code. Nothing was changed. Try again.');
      if (err?.code === 'OTP_LOCKED') setLocked(true);
      else input.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await authApi.requestOtp(email);
      setCooldown(COOLDOWN);
      setCode('');
      setError(null);
      setLocked(false);
      toast.success('New code sent', `We sent a new code to ${email}.`);
      input.current?.focus();
    } catch (e) {
      setError(isAppError(e) ? e.message : 'We could not send a new code. Try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
    >
      <p>
        We sent a {LENGTH}-digit code to <strong className={styles.email}>{email}</strong>. The code
        expires in {expiresInMinutes} minutes.
      </p>
      {USE_MOCK && (
        <Alert tone="info" title="Demo mode">
          Use the code <strong>{DEMO_OTP}</strong>. No email is sent.
        </Alert>
      )}
      <Input
        ref={input}
        label="6-digit code"
        hint="Numbers only. You can paste the code."
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={LENGTH}
        value={code}
        onChange={(e) => setDigits(e.target.value)}
        onPaste={onPaste}
        error={error ?? undefined}
        disabled={locked}
        required
        className={styles.code}
      />
      {/* announces the error immediately; the visible copy above is linked to the field */}
      <p role="alert" className="sr-only">
        {error ?? ''}
      </p>
      <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} disabled={locked}>
        Verify and log in
      </Button>
      <div className={styles.row}>
        <Button
          variant="tertiary"
          onClick={() => void resend()}
          disabled={cooldown > 0 || resending}
          loading={resending}
        >
          {cooldown > 0 ? `Resend code in ${cooldown} s` : 'Resend code'}
        </Button>
        <Button variant="tertiary" onClick={onChangeEmail}>
          Use a different email
        </Button>
      </div>
    </form>
  );
}
