import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Select, Sheet, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { tasksApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Task, type TaskStatus } from '@/types';
import { STATUSES } from './taskUtils';
import styles from '../Tasks.module.css';

const NOTE_MESSAGE = 'Add a short note or a link that shows what you finished.';

const schema = z
  .object({
    status: z.string(),
    note: z.string().trim().max(500, 'Keep the note under 500 characters.'),
  })
  .refine((v: { status: string; note: string }) => v.status !== 'done' || v.note.length >= 3, {
    path: ['note'],
    message: NOTE_MESSAGE,
  });

interface FormValues {
  status: string;
  note: string;
}

interface Props {
  task: Task;
  onClose: () => void;
}

/** Status To do → In progress → Done. Done needs a completion note (a private link is fine). */
export function UpdateTaskSheet({ task, onClose }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { status: task.status, note: task.completionNote ?? '' },
    shouldFocusError: true,
  });

  const status = watch('status') as TaskStatus;
  const pastDue = new Date(task.dueDate).getTime() < Date.now();

  const update = useMutation({
    mutationFn: (v: FormValues) =>
      tasksApi.updateTask(task.id, {
        status: v.status as TaskStatus,
        completionNote: v.status === 'done' ? v.note : undefined,
      }),
    onSuccess: async (t) => {
      await qc.invalidateQueries({ queryKey: qk.tasks(task.teamId) });
      toast.success(
        t.status === 'done' ? 'Task marked as done' : 'Task updated',
        t.isLate ? 'It was finished after the due date, so it is marked Late.' : undefined,
      );
      onClose();
    },
    onError: (e) => {
      if (isAppError(e) && e.details?.field === 'completionNote') {
        setError('note', { type: 'server', message: e.message });
        return;
      }
      setFormError(
        `${e instanceof Error ? e.message : 'Something went wrong.'} Nothing was changed.`,
      );
    },
  });

  return (
    <Sheet
      open
      onClose={onClose}
      title="Update task"
      description={task.title}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="update-task-form"
            variant="primary"
            loading={update.isPending}
          >
            Save update
          </Button>
        </>
      }
    >
      <form
        id="update-task-form"
        noValidate
        onSubmit={(e) => {
          setFormError(null);
          void handleSubmit((v) => {
            if (v.status === task.status) onClose();
            else update.mutate(v);
          })(e);
        }}
        className={styles.form}
      >
        {formError && (
          <Alert tone="error" title="The task was not updated">
            {formError}
          </Alert>
        )}
        <Select label="Status" {...register('status')}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        {status === 'done' && (
          <>
            <Textarea
              label="Completion note or private link"
              required
              rows={4}
              hint="Why we ask: your team leader and supervisor use this note to check the work is really finished."
              error={errors.note?.message}
              {...register('note')}
            />
            {pastDue && task.status !== 'done' && (
              <Alert tone="info" title="This task is past its due date">
                It will be marked Late when you save.
              </Alert>
            )}
          </>
        )}
      </form>
    </Sheet>
  );
}
