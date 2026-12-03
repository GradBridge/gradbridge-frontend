import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Input, buttonStyles } from '@/components/ui';
import { roleHome, safeNext, paths } from '@/routes/paths';
import { authApi } from '@/services/api';
import { isAppError } from '@/types';
import { AuthCard } from '../components/AuthCard';
import { DemoAccounts } from '../components/DemoAccounts';
import { OtpStep } from '../components/OtpStep';
import { loginSchema, type LoginForm } from '../schemas';
import styles from './Login.module.css';

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [sentTo, setSentTo] = useState<string | null>(null);
  // how long the code lives, as reported by the server
  const [minutes, setMinutes] = useState(10);
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: '' } });

  const send = handleSubmit(async ({ email }) => {
    setBanner(null);
    try {
      const sent = await authApi.requestOtp(email);
      setMinutes(Math.max(1, Math.round(sent.expiresInSeconds / 60)));
      setSentTo(email);
    } catch (e) {
      if (isAppError(e) && e.code === 'NOT_FOUND') setError('email', { message: e.message });
      else
        setBanner(
          isAppError(e) ? e.message : 'We could not send the code. Nothing was changed. Try again.',
        );
    }
  });

  if (sentTo) {
    return (
      <AuthCard title="Enter your code">
        <OtpStep
          email={sentTo}
          expiresInMinutes={minutes}
          onChangeEmail={() => setSentTo(null)}
          onVerified={(u) => navigate(next ?? roleHome(u.role), { replace: true })}
        />
      </AuthCard>
    );
  }

  const registerLink = next ? `${paths.register}?next=${encodeURIComponent(next)}` : paths.register;
  return (
    <AuthCard
      title="Log in"
      description="Enter your email and we will send you a 6-digit code. There is no password to remember."
      footer={
        <DemoAccounts onPick={(email) => setValue('email', email, { shouldValidate: true })} />
      }
    >
      <form noValidate onSubmit={(e) => void send(e)} className={styles.form}>
        {banner && (
          <Alert tone="error" title="Could not send the code">
            {banner}
          </Alert>
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
          Send code
        </Button>
      </form>
      <p className="caption">
        Doctors and administrators: invited accounts only. Use the email the college invited.
      </p>
      <div className={styles.alt}>
        <p>New here?</p>
        <Link to={registerLink} className={buttonStyles('secondary', 'md', { fullWidth: true })}>
          Create a student or company account
        </Link>
      </div>
    </AuthCard>
  );
}
