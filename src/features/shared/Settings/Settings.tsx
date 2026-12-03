import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Input, SegmentedControl, Select, Switch } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useHashScroll } from '@/hooks/useHashScroll';
import { usePreferences } from '@/hooks/usePreferences';
import { useToast } from '@/hooks/useToast';
import { usersApi } from '@/services/api';
import type { Profile } from '@/services/api/users';
import { qk } from '@/services/queryKeys';
import { DEPARTMENTS, isAppError, type Department, type Preferences } from '@/types';
import styles from './Settings.module.css';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
  department: z.string().optional(),
});
type Form = z.infer<typeof schema>;

const ROLE_LABEL = {
  student: 'Student',
  doctor: 'Doctor',
  company: 'Company',
  admin: 'Administrator',
} as const;

function SettingsForm({ profile, prefs }: { profile: Profile; prefs: Preferences }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { updateUser } = useAuth();
  const { textSize, setTextSize, highContrast, setHighContrast } = usePreferences();
  const [notify, setNotify] = useState({
    notifyEmail: prefs.notifyEmail,
    notifyDigest: prefs.notifyDigest,
    notifyDefense: prefs.notifyDefense,
  });
  const hasDepartment = profile.role === 'student' || profile.role === 'doctor';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: profile.name, department: profile.department ?? '' },
  });

  const save = useMutation({
    mutationFn: async (v: Form) => {
      const [p] = await Promise.all([
        usersApi.updateProfile({
          name: v.name,
          ...(hasDepartment && v.department ? { department: v.department as Department } : {}),
        }),
        usersApi.updatePreferences({ textSize, highContrast, ...notify }),
      ]);
      return p;
    },
    onSuccess: (p) => {
      updateUser({ name: p.name });
      void qc.invalidateQueries({ queryKey: qk.profile });
      void qc.invalidateQueries({ queryKey: qk.preferences });
      toast.success('Settings saved', 'Your profile and preferences were updated.');
    },
    onError: (e) => {
      if (isAppError(e) && e.details?.field === 'name') setError('name', { message: e.message });
      else
        toast.error(
          'Could not save',
          isAppError(e) ? e.message : 'Nothing was changed. Try again.',
        );
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit((v) => save.mutate(v))(e)}
      className={styles.form}
    >
      <Card
        as="section"
        aria-labelledby="profile-title"
        id="profile"
        header={<h2 id="profile-title">Profile</h2>}
      >
        <div className={styles.fields}>
          <Input
            label="Full name"
            autoComplete="name"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email"
            value={profile.email}
            disabled
            readOnly
            hint="Your email is your login and cannot be changed here. Contact the college if it is wrong."
          />
          <div>
            <p className={styles.fixedLabel}>Account type</p>
            <p>{ROLE_LABEL[profile.role]}</p>
          </div>
          {hasDepartment && (
            <Select label="Department" {...register('department')}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          )}
          {profile.companyName && (
            <div>
              <p className={styles.fixedLabel}>Company</p>
              <p>{profile.companyName}</p>
            </div>
          )}
        </div>
      </Card>

      <Card
        as="section"
        aria-labelledby="language-title"
        header={<h2 id="language-title">Language</h2>}
      >
        <Select label="Language" hint="Arabic is coming soon.">
          <option value="en">English</option>
          <option value="ar" disabled>
            العربية (coming soon)
          </option>
        </Select>
      </Card>

      <Card
        as="section"
        aria-labelledby="display-title"
        header={<h2 id="display-title">Display</h2>}
      >
        <div className={styles.fields}>
          <Alert tone="info">
            Display changes apply immediately. They are remembered on this device and saved to your
            account when you save.
          </Alert>
          <div>
            <p className={styles.fixedLabel}>Text size</p>
            <SegmentedControl
              label="Text size"
              value={textSize}
              onChange={(v) => setTextSize(v === 'large' ? 'large' : 'normal')}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'large', label: 'Larger' },
              ]}
            />
          </div>
          <Switch
            label="High contrast"
            description="Darker text and stronger borders."
            checked={highContrast}
            onChange={setHighContrast}
          />
        </div>
      </Card>

      <Card
        as="section"
        aria-labelledby="notify-title"
        header={<h2 id="notify-title">Notifications</h2>}
      >
        <div className={styles.fields}>
          <Switch
            label="Email notifications"
            description="Get an email when something needs your attention."
            checked={notify.notifyEmail}
            onChange={(v) => setNotify((n) => ({ ...n, notifyEmail: v }))}
          />
          <Switch
            label="Weekly digest"
            description="One email each week with what happened."
            checked={notify.notifyDigest}
            onChange={(v) => setNotify((n) => ({ ...n, notifyDigest: v }))}
          />
          <Switch
            label="Defense reminders"
            description="Reminders before a defense or meeting."
            checked={notify.notifyDefense}
            onChange={(v) => setNotify((n) => ({ ...n, notifyDefense: v }))}
          />
        </div>
      </Card>

      <div className={styles.actions}>
        <Button type="submit" variant="primary" size="lg" loading={save.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export default function Settings() {
  const profile = useQuery({ queryKey: qk.profile, queryFn: () => usersApi.getProfile() });
  const prefs = useQuery({ queryKey: qk.preferences, queryFn: () => usersApi.getPreferences() });
  const { user } = useAuth();
  // `#profile` from the sidebar scrolls here once the form exists
  useHashScroll(profile.isSuccess && prefs.isSuccess);

  return (
    <div className="page">
      <PageHeader
        title="Profile & settings"
        description="Your details, display and notification choices."
      />
      {profile.isPending || prefs.isPending ? (
        <LoadingState variant="page" />
      ) : profile.isError || prefs.isError ? (
        <ErrorState
          error={profile.error ?? prefs.error}
          onRetry={() => {
            void profile.refetch();
            void prefs.refetch();
          }}
        />
      ) : (
        <SettingsForm key={user?.id} profile={profile.data} prefs={prefs.data} />
      )}
    </div>
  );
}
