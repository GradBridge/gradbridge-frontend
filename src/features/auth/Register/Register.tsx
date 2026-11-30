import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Input, Radio, RadioGroup, Select, buttonStyles } from '@/components/ui';
import { paths, roleHome, safeNext } from '@/routes/paths';
import { authApi } from '@/services/api';
import { DEPARTMENTS, isAppError } from '@/types';
import { COLLEGE_DOMAIN } from '@/utils/constants';
import { AuthCard } from '../components/AuthCard';
import { OtpStep } from '../components/OtpStep';
import { registerSchema, type RegisterForm } from '../schemas';
import styles from './Register.module.css';

export default function Register() {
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
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'student',
      name: '',
      email: '',
      department: '',
      companyName: '',
      registrationNumber: '',
      website: '',
    },
  });
  const role = watch('role');
  const company = role === 'company';

  const submit = handleSubmit(async (v) => {
    setBanner(null);
    try {
      await authApi.register(
        company
          ? {
              role: 'company',
              name: v.name,
              email: v.email,
              companyName: v.companyName,
              workEmail: v.email,
              registrationNumber: v.registrationNumber,
              website: v.website,
            }
          : {
              role: 'student',
              name: v.name,
              email: v.email,
              department: v.department as (typeof DEPARTMENTS)[number],
            },
      );
      const sent = await authApi.requestOtp(v.email);
      setMinutes(Math.max(1, Math.round(sent.expiresInSeconds / 60)));
      setSentTo(v.email);
    } catch (e) {
      if (isAppError(e)) {
        const field = e.details?.field as keyof RegisterForm | undefined;
        if (field && field in v) setError(field, { message: e.message });
        else if (e.code === 'CONFLICT') setError('email', { message: e.message });
        else setBanner(e.message);
      } else setBanner('We could not create the account. Nothing was changed. Try again.');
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

  const loginLink = next ? `${paths.login}?next=${encodeURIComponent(next)}` : paths.login;
  return (
    <AuthCard
      title="Create your account"
      description="Students and companies can register here. We will email you a code to confirm your address."
    >
      <form noValidate onSubmit={(e) => void submit(e)} className={styles.form}>
        {banner && (
          <Alert tone="error" title="Could not create the account">
            {banner}
          </Alert>
        )}
        <RadioGroup
          legend="I am a"
          required
          hint="Doctors and administrators cannot register here. Invited accounts only."
        >
          <Radio
            value="student"
            label="Student"
            description="Build and publish a graduation project."
            variant="card"
            {...register('role')}
          />
          <Radio
            value="company"
            label="Company"
            description="Find verified projects and post challenges."
            variant="card"
            {...register('role')}
          />
        </RadioGroup>

        <Input
          label="Your full name"
          autoComplete="name"
          required
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label={company ? 'Work email' : 'College email'}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          hint={
            company
              ? 'Use an address at your company, not a personal one.'
              : `It ends with ${COLLEGE_DOMAIN}`
          }
          error={errors.email?.message}
          {...register('email')}
        />

        {!company && (
          <Select
            label="Department"
            required
            error={errors.department?.message}
            {...register('department')}
          >
            <option value="">Choose your department</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        )}

        {company && (
          <>
            <Input
              label="Company name"
              autoComplete="organization"
              required
              error={errors.companyName?.message}
              {...register('companyName')}
            />
            <Input
              label="Commercial registration number"
              required
              error={errors.registrationNumber?.message}
              {...register('registrationNumber')}
            />
            <Input
              label="Website"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://"
              required
              error={errors.website?.message}
              {...register('website')}
            />
            <Alert tone="info" title="Verification comes first">
              Your company starts as Unverified. The college checks your details before you can show
              interest in projects.
            </Alert>
          </>
        )}

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
          Create account and send code
        </Button>
      </form>
      <div className={styles.alt}>
        <p>Already have an account?</p>
        <Link to={loginLink} className={buttonStyles('secondary', 'md', { fullWidth: true })}>
          Log in
        </Link>
      </div>
    </AuthCard>
  );
}
