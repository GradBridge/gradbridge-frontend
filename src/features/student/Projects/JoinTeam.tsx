import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Input, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { paths } from '@/routes/paths';
import { teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError } from '@/types';
import { AlreadyInProject, WaitingForLeader } from './components/StateViews';
import styles from './Projects.module.css';

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Enter the team code.')
    .max(12, 'Team codes are 6 characters long. Check the code with your team leader.'),
});

interface FormValues {
  code: string;
}

export default function JoinTeam() {
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });
  const [sentTo, setSentTo] = useState<string | null>(null);

  // After a successful request the workspace flips to "pending"; keep showing the answer meanwhile.
  if (sentTo) return <WaitingForLeader teamName={sentTo} />;

  return (
    <QueryState query={workspace}>
      {(ws) =>
        ws.membership === 'active' ? (
          <AlreadyInProject workspace={ws} action="join" />
        ) : ws.membership === 'pending' ? (
          <WaitingForLeader teamName={ws.pendingTeamName ?? 'the team'} />
        ) : (
          <JoinForm onSent={setSentTo} />
        )
      }
    </QueryState>
  );
}

function JoinForm({ onSent }: { onSent: (teamName: string) => void }) {
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
    shouldFocusError: true,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const join = useMutation({
    mutationFn: (v: FormValues) => teamsApi.joinTeam(v.code),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: qk.workspace });
      onSent(res.teamName);
    },
    onError: (e) => {
      setFormError(null);
      if (!isAppError(e)) {
        setFormError('Something went wrong. Your request was not sent. Try again.');
        return;
      }
      // Already in a project / already asked: the page switches to the explanation.
      if (e.code === 'ALREADY_IN_PROJECT' || e.code === 'ALREADY_REQUESTED') {
        void qc.invalidateQueries({ queryKey: qk.workspace });
        return;
      }
      // Not found, turned off, expired, team full: each has its own message beside the field.
      if (e.code === 'NETWORK' || e.status >= 500) {
        setFormError(`${e.message} Your request was not sent.`);
        return;
      }
      setError('code', { type: 'server', message: e.message });
    },
  });

  return (
    <div className="page">
      <PageHeader
        title="Join a team"
        description="Enter the 6-character code from your team leader. The leader has to approve your request before you can see the team's work."
      />
      <form
        noValidate
        className={styles.form}
        onSubmit={(e) => {
          setFormError(null);
          void handleSubmit((v) => join.mutate(v))(e);
        }}
      >
        {formError && (
          <Alert tone="error" title="Your request was not sent">
            {formError}
          </Alert>
        )}
        <Input
          label="Team code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          hint="For example K7M4QX. Letters are not case sensitive."
          error={errors.code?.message}
          className={styles.codeInput}
          {...register('code')}
        />
        <div className={styles.actions}>
          <Button type="submit" variant="primary" size="lg" loading={join.isPending}>
            Send join request
          </Button>
          <Link to={paths.student.dashboard} className={buttonStyles('tertiary')}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
