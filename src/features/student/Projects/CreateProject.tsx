import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Input, Select, Textarea, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { paths } from '@/routes/paths';
import { teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { FIELDS, isAppError, type Field, type Project, type TeamDetail } from '@/types';
import { FIELD_LABEL } from '@/utils/strings';
import { AlreadyInProject, WaitingForLeader } from './components/StateViews';
import { JoinCodeCard } from './components/JoinCodeCard';
import styles from './Projects.module.css';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Project name must be at least 3 characters.')
    .max(80, 'Project name can be at most 80 characters.'),
  field: z.string().min(1, 'Choose a field.'),
  supervisorId: z.string().min(1, 'Choose a supervising doctor.'),
  description: z.string().trim().max(280, 'Keep the description under 280 characters.'),
});

interface FormValues {
  name: string;
  field: string;
  supervisorId: string;
  description: string;
}

type Created = { project: Project; team: TeamDetail };

export default function CreateProject() {
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });
  const [created, setCreated] = useState<Created | null>(null);

  // Show the result first: creating the project changes the workspace, which would otherwise
  // flip this page to "you already have a project" before the leader sees the join code.
  if (created) return <CreatedView result={created} />;

  return (
    <QueryState query={workspace}>
      {(ws) =>
        ws.membership === 'active' ? (
          <AlreadyInProject workspace={ws} action="create" />
        ) : ws.membership === 'pending' ? (
          <WaitingForLeader teamName={ws.pendingTeamName ?? 'the team'} />
        ) : (
          <CreateForm onCreated={setCreated} />
        )
      }
    </QueryState>
  );
}

function CreateForm({ onCreated }: { onCreated: (c: Created) => void }) {
  const qc = useQueryClient();
  const supervisors = useQuery({
    queryKey: qk.supervisors,
    queryFn: teamsApi.listAvailableSupervisors,
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', field: '', supervisorId: '', description: '' },
    shouldFocusError: true,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (v: FormValues) =>
      teamsApi.createProject({
        name: v.name,
        field: v.field as Field,
        supervisorId: v.supervisorId,
        description: v.description || undefined,
      }),
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: qk.workspace });
      onCreated(result);
    },
    onError: (e) => {
      setFormError(null);
      if (isAppError(e)) {
        const field = e.details?.field;
        if (e.code === 'VALIDATION' && typeof field === 'string' && field in schema.shape) {
          setError(field as keyof FormValues, { type: 'server', message: e.message });
          return;
        }
        if (e.code === 'ALREADY_IN_PROJECT') {
          // the page now shows the explanation instead of the form
          void qc.invalidateQueries({ queryKey: qk.workspace });
          return;
        }
        setFormError(`${e.message} Nothing was saved.`);
        return;
      }
      setFormError('Something went wrong. Nothing was saved. Try again.');
    },
  });

  return (
    <div className="page">
      <PageHeader
        title="Create a project"
        description="Start your graduation project. It stays private until it is defended and approved. You become the team leader and get a code to invite your teammates."
      />
      <form
        noValidate
        className={styles.form}
        onSubmit={(e) => {
          setFormError(null);
          void handleSubmit((v) => create.mutate(v))(e);
        }}
      >
        {formError && (
          <Alert tone="error" title="The project was not created">
            {formError}
          </Alert>
        )}
        <Input
          label="Project name"
          required
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <Select label="Field" required error={errors.field?.message} {...register('field')}>
          <option value="">Choose a field</option>
          {FIELDS.map((f) => (
            <option key={f} value={f}>
              {FIELD_LABEL[f]}
            </option>
          ))}
        </Select>
        {supervisors.isError ? (
          <Alert
            tone="error"
            title="We could not load the doctors"
            action={
              <Button onClick={() => void supervisors.refetch()} loading={supervisors.isRefetching}>
                Try again
              </Button>
            }
          >
            The list of supervising doctors is managed by the college. Nothing was saved.
          </Alert>
        ) : (
          <Select
            label="Supervising doctor"
            required
            hint="Your doctor receives a supervision request when you create the project."
            error={errors.supervisorId?.message}
            disabled={supervisors.isPending}
            {...register('supervisorId')}
          >
            <option value="">
              {supervisors.isPending ? 'Loading doctors…' : 'Choose your supervising doctor'}
            </option>
            {(supervisors.data ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.department})
              </option>
            ))}
          </Select>
        )}
        <Textarea
          label="Short description (optional)"
          hint="One or two sentences about the problem you want to solve. You can change it later."
          rows={4}
          maxLength={280}
          error={errors.description?.message}
          {...register('description')}
        />
        <div className={styles.actions}>
          <Button type="submit" variant="primary" size="lg" loading={create.isPending}>
            Create project
          </Button>
          <Link to={paths.student.dashboard} className={buttonStyles('tertiary')}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

function CreatedView({ result }: { result: Created }) {
  const { project, team } = result;
  return (
    <div className="page">
      <PageHeader
        title="Your project is created"
        description={`${project.name} is private and in progress. You are the team leader of ${team.name}.`}
        action={
          <Link to={paths.student.dashboard} className={buttonStyles('primary', 'lg')}>
            Go to dashboard
          </Link>
        }
      />
      <Alert tone="success" title={`Supervision request sent to ${team.supervisorName}`}>
        You can start planning tasks now. Your doctor will follow your progress once they accept.
      </Alert>
      <JoinCodeCard joinCode={team.joinCode} />
      <p>
        <Link to={paths.student.team}>Manage your team and join requests</Link>
      </p>
    </div>
  );
}
