import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Checkbox, Textarea } from '@/components/ui';
import { LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { reportsApi, tasksApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type TeamDetail } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../WeeklyReports.module.css';

const lines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

const schema = z
  .object({
    picked: z.array(z.string()),
    extra: z.string(),
    next: z.string().trim().min(5, 'Say what you plan to do next week (at least 5 characters).'),
    blockers: z.string(),
  })
  .refine((v) => v.picked.length > 0 || lines(v.extra).length > 0, {
    path: ['extra'],
    message: 'List at least one thing you completed: tick a task or write one below.',
  });
type Values = z.infer<typeof schema>;

const WEEK = 7 * 86400000;

export function ReportForm({ team }: { team: TeamDetail }) {
  const qc = useQueryClient();
  const toast = useToast();
  const tasks = useQuery({
    queryKey: qk.tasks(team.id),
    queryFn: () => tasksApi.listTasks(team.id),
  });
  const recent = useMemo(
    () =>
      (tasks.data ?? []).filter(
        (t) =>
          t.status === 'done' &&
          t.completedAt &&
          Date.now() - new Date(t.completedAt).getTime() <= WEEK,
      ),
    [tasks.data],
  );

  if (tasks.isPending) return <LoadingState variant="list" />;
  return <Form team={team} recent={recent} qc={qc} toast={toast} />;
}

function Form({
  team,
  recent,
  qc,
  toast,
}: {
  team: TeamDetail;
  recent: Array<{ id: string; title: string; completedAt?: string }>;
  qc: ReturnType<typeof useQueryClient>;
  toast: ReturnType<typeof useToast>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { picked: recent.map((t) => t.id), extra: '', next: '', blockers: '' },
  });

  const send = useMutation({
    mutationFn: (v: Values) =>
      reportsApi.sendWeeklyReport(team.id, {
        completed: [
          ...recent.filter((t) => v.picked.includes(t.id)).map((t) => t.title),
          ...lines(v.extra),
        ],
        next: v.next,
        blockers: v.blockers,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.weeklyReports(team.id) });
      void qc.invalidateQueries({ queryKey: qk.doctor.reports });
      toast.success('Report sent', `${team.supervisorName} can read it now.`);
      reset({ picked: recent.map((t) => t.id), extra: '', next: '', blockers: '' });
    },
    onError: (e) => {
      const field = isAppError(e) ? e.details?.field : undefined;
      if (field === 'next') setError('next', { message: (e as Error).message });
      if (field === 'completed') setError('extra', { message: (e as Error).message });
    },
  });
  const generic =
    send.isError && !(isAppError(send.error) && send.error.details?.field) ? send.error : null;

  return (
    <Card header={<h2 className={styles.cardTitle}>This week’s report</h2>}>
      {send.isSuccess && (
        <Alert tone="success" title="Report sent">
          {team.supervisorName} can read it now. It is listed under Previous reports.
        </Alert>
      )}
      <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate className={styles.form}>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Completed this week</legend>
          {recent.length === 0 ? (
            <p className="caption">
              No task was marked done in the last 7 days. Write what you finished below.
            </p>
          ) : (
            <>
              <p className="caption">
                Pre-filled from tasks your team finished since{' '}
                {formatDate(new Date(Date.now() - 7 * 86400000).toISOString())}. Untick anything you
                do not want to report.
              </p>
              <ul className={styles.picks}>
                {recent.map((t) => (
                  <li key={t.id}>
                    <Checkbox label={t.title} value={t.id} {...register('picked')} />
                  </li>
                ))}
              </ul>
            </>
          )}
          <Textarea
            label="Anything else you completed (one per line)"
            rows={3}
            error={errors.extra?.message}
            {...register('extra')}
          />
        </fieldset>
        <Textarea
          label="Next week"
          required
          hint="What will the team work on?"
          error={errors.next?.message}
          {...register('next')}
        />
        <Textarea
          label="Blockers"
          hint="Anything slowing you down? Leave empty if there is nothing."
          {...register('blockers')}
        />
        {generic && (
          <Alert tone="error" title="Report not sent">
            {generic instanceof Error ? generic.message : 'Something went wrong.'} Your text is
            still here, so you can try again.
          </Alert>
        )}
        <div>
          <Button type="submit" variant="primary" loading={send.isPending}>
            Send report
          </Button>
        </div>
      </form>
    </Card>
  );
}
