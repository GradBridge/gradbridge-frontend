import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Select, Textarea } from '@/components/ui';
import { LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { challengesApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../Opportunities.module.css';

const schema = z.object({
  text: z.string().trim().min(20, 'Describe your idea in at least 20 characters.'),
  projectId: z.string(),
});
type Values = z.infer<typeof schema>;

/** Everything about "can this person send a proposal now?" for one open challenge. */
export function ProposalSection({
  challengeId,
  deadline,
  onClosed,
}: {
  challengeId: string;
  deadline: string;
  onClosed: () => void;
}) {
  const ws = useQuery({ queryKey: qk.workspace, queryFn: () => teamsApi.getMyWorkspace() });
  const mine = useQuery({
    queryKey: qk.challenges.myProposals,
    queryFn: () => challengesApi.listMyProposals(),
  });
  if (ws.isPending || mine.isPending) return <LoadingState variant="list" />;

  const sent = mine.data?.find((p) => p.challengeId === challengeId);
  if (sent)
    return (
      <section aria-labelledby="sent-h" className={styles.detail}>
        <Alert tone="success" title="Proposal sent">
          Your team sent this proposal on {formatDate(sent.createdAt)}. The company can read it now.
        </Alert>
        <h3 id="sent-h" className={styles.h3}>
          What you sent
        </h3>
        <p className={styles.sent}>{sent.text}</p>
      </section>
    );

  const w = ws.data;
  if (!w || w.membership !== 'active' || !w.team)
    return (
      <Alert tone="info" title="Only teams can send proposals">
        Create a project or join a team first. Your team leader then sends the proposal.
      </Alert>
    );
  if (!w.isLeader)
    return (
      <Alert tone="info" title="Only your team leader can send a proposal">
        Talk to your leader if your team wants to answer this challenge.
      </Alert>
    );
  return (
    <Form
      challengeId={challengeId}
      deadline={deadline}
      project={w.project ? { id: w.project.id, name: w.project.name } : undefined}
      onClosed={onClosed}
    />
  );
}

function Form({
  challengeId,
  deadline,
  project,
  onClosed,
}: {
  challengeId: string;
  deadline: string;
  project?: { id: string; name: string };
  onClosed: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { text: '', projectId: '' },
  });

  const send = useMutation({
    mutationFn: (v: Values) =>
      challengesApi.submitProposal(challengeId, {
        text: v.text,
        projectId: v.projectId || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.challenges.myProposals });
      void qc.invalidateQueries({ queryKey: qk.challenges.public });
      toast.success('Proposal sent', 'The company can read it now.');
    },
    onError: (e) => {
      if (isAppError(e) && e.details?.field === 'text') setError('text', { message: e.message });
      else if (isAppError(e) && /closed/i.test(e.message)) onClosed();
    },
  });
  const generic =
    send.isError &&
    !(isAppError(send.error) && (send.error.details?.field || /closed/i.test(send.error.message)))
      ? send.error
      : null;

  return (
    <form className={styles.form} onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
      <h3 className={styles.h3}>Send a proposal</h3>
      <Textarea
        label="Your proposal"
        required
        rows={6}
        hint={`What would your team build, and why are you the right team? Open until ${formatDate(deadline)}.`}
        error={errors.text?.message}
        {...register('text')}
      />
      {project && (
        <Select
          label="Link one of your projects (optional)"
          hint="Shows the company what you have built before."
          {...register('projectId')}
        >
          <option value="">No project link</option>
          <option value={project.id}>{project.name}</option>
        </Select>
      )}
      {generic && (
        <Alert tone="error" title="Proposal not sent">
          {generic instanceof Error ? generic.message : 'Something went wrong.'} Your text is still
          here.
        </Alert>
      )}
      <div>
        <Button type="submit" variant="primary" loading={send.isPending}>
          Send proposal
        </Button>
      </div>
    </form>
  );
}
