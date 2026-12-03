import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  Sheet,
  Table,
  Textarea,
  type Column,
} from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useCompanyStatus } from '@/hooks/useCompanyStatus';
import { useToast } from '@/hooks/useToast';
import { challengesApi } from '@/services/api';
import type { ChallengeView } from '@/services/api/challenges';
import { qk } from '@/services/queryKeys';
import { isAppError, type ChallengeStatus } from '@/types';
import { formatDate } from '@/utils/format';
import { paths } from '@/routes/paths';
import styles from './Challenges.module.css';

const schema = z.object({
  title: z.string().trim().min(5, 'Write a clear title (at least 5 characters).'),
  description: z.string().trim().min(20, 'Describe the challenge (at least 20 characters).'),
  deadline: z
    .string()
    .min(1, 'Choose a deadline.')
    .refine((v) => new Date(v).getTime() > Date.now(), 'The deadline must be in the future.'),
});
type Values = z.infer<typeof schema>;

/** A published challenge whose deadline passed is shown as Closed, whatever the server has recorded yet. */
const shownStatus = (c: ChallengeView): ChallengeStatus =>
  c.status === 'published' && new Date(c.deadline).getTime() < Date.now() ? 'closed' : c.status;

function NewChallengeSheet({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', deadline: '' },
  });
  const create = useMutation({
    mutationFn: (v: Values) =>
      challengesApi.createChallenge({
        title: v.title.trim(),
        description: v.description.trim(),
        deadline: new Date(`${v.deadline}T23:59:00`).toISOString(),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.challenges.mine });
      toast.success('Challenge sent for review', 'The college checks it before it is published.');
      onClose();
    },
    onError: (e) =>
      toast.error(
        'Could not create the challenge',
        isAppError(e) ? e.message : 'Nothing was saved.',
      ),
  });
  return (
    <Sheet
      open
      onClose={onClose}
      title="New challenge"
      description="Describe a real problem for student teams. This is not a job advertisement."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="challenge-form" loading={create.isPending}>
            Send for review
          </Button>
        </>
      }
    >
      <form
        id="challenge-form"
        noValidate
        className={styles.form}
        onSubmit={handleSubmit((v) => create.mutate(v))}
      >
        <Input label="Title" required error={errors.title?.message} {...register('title')} />
        <Textarea
          label="Description"
          required
          rows={6}
          error={errors.description?.message}
          {...register('description')}
        />
        <Input
          label="Deadline"
          type="date"
          required
          error={errors.deadline?.message}
          {...register('deadline')}
        />
      </form>
    </Sheet>
  );
}

function Proposals({ challenge }: { challenge: ChallengeView }) {
  const query = useQuery({
    queryKey: qk.challenges.proposals(challenge.id),
    queryFn: () => challengesApi.listProposals(challenge.id),
  });
  return (
    <section aria-labelledby="prop-h" className={styles.section}>
      <h2 id="prop-h">Proposals for “{challenge.title}”</h2>
      <QueryState
        query={query}
        loading="list"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            title="No proposals yet"
            description="Student teams can send proposals while the challenge is open."
          />
        }
      >
        {(rows) => (
          <ul className={styles.list}>
            {rows.map((p) => (
              <li key={p.id}>
                <Card>
                  <strong>{p.teamName}</strong>
                  <p>{p.text}</p>
                  {p.projectId && (
                    <p className="caption">
                      Linked project: <Link to={paths.project(p.projectId)}>View project</Link>
                    </p>
                  )}
                  <p className="caption">
                    Sent {formatDate(p.createdAt)}. Contact goes through the college.
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}

export default function Challenges() {
  const { isVerified, isPending: statusPending } = useCompanyStatus();
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<ChallengeView | null>(null);
  const query = useQuery({ queryKey: qk.challenges.mine, queryFn: challengesApi.listMyChallenges });

  const columns: Column<ChallengeView>[] = [
    {
      key: 'title',
      header: 'Challenge',
      mobileLabel: 'Challenge',
      rowHeader: true,
      render: (c) => c.title,
    },
    {
      key: 'status',
      header: 'Status',
      mobileLabel: 'Status',
      render: (c) => <StatusBadge kind="challenge" value={shownStatus(c)} />,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      mobileLabel: 'Deadline',
      render: (c) => formatDate(c.deadline),
    },
    {
      key: 'proposals',
      header: 'Proposals',
      mobileLabel: 'Proposals',
      render: (c) => c.proposalCount,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Challenges"
        description="Post real problems and read the proposals student teams send."
        action={
          <Button variant="primary" onClick={() => setCreating(true)} disabled={!isVerified}>
            New challenge
          </Button>
        }
      />
      {!statusPending && !isVerified && (
        <Alert tone="warning" title="Only verified companies can post challenges">
          <Link to={paths.company.verification}>Check your verification status</Link>.
        </Alert>
      )}
      <QueryState
        query={query}
        loading="table"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Briefcase size={28} />}
            title="No challenges yet"
            description="Your challenges and their review status appear here."
          />
        }
      >
        {(rows) => (
          <Table
            caption="My challenges"
            columns={columns}
            rows={rows}
            rowKey={(c) => c.id}
            rowActions={(c) => (
              <Button variant="secondary" onClick={() => setSelected(c)}>
                View proposals<span className="sr-only"> for {c.title}</span>
              </Button>
            )}
          />
        )}
      </QueryState>
      {selected && <Proposals challenge={selected} />}
      {creating && <NewChallengeSheet onClose={() => setCreating(false)} />}
    </div>
  );
}
