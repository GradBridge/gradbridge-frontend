import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Input, Select, Sheet, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { tasksApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { PHASES, isAppError, type Phase, type TeamMemberView } from '@/types';
import styles from '../Tasks.module.css';

const schema = z.object({
  phase: z.string().min(1, 'Choose a phase.'),
  title: z.string().trim().min(1, 'Give the task a title.').max(120, 'Keep the title short.'),
  description: z.string().trim().max(500, 'Keep the description under 500 characters.'),
  dueDate: z.string().min(1, 'Choose a due date.'),
  assigneeId: z.string(),
});

interface FormValues {
  phase: string;
  title: string;
  description: string;
  dueDate: string;
  assigneeId: string;
}

interface Props {
  teamId: string;
  members: TeamMemberView[];
  onClose: () => void;
}

/** Leader only. A bottom sheet on phones (the Sheet handles keyboard-safe scrolling). */
export function NewTaskSheet({ teamId, members, onClose }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { phase: '', title: '', description: '', dueDate: '', assigneeId: '' },
    shouldFocusError: true,
  });

  const create = useMutation({
    mutationFn: (v: FormValues) =>
      tasksApi.createTask(teamId, {
        phase: v.phase as Phase,
        title: v.title,
        description: v.description || undefined,
        dueDate: new Date(`${v.dueDate}T23:59:00`).toISOString(),
        assigneeId: v.assigneeId || null,
      }),
    onSuccess: async (task) => {
      await qc.invalidateQueries({ queryKey: qk.tasks(teamId) });
      toast.success('Task created', `"${task.title}" was added to ${task.phase}.`);
      onClose();
    },
    onError: (e) => {
      const field = isAppError(e) ? e.details?.field : undefined;
      if (isAppError(e) && e.code === 'VALIDATION' && typeof field === 'string') {
        setError(field as keyof FormValues, { type: 'server', message: e.message });
        return;
      }
      setFormError(
        `${e instanceof Error ? e.message : 'Something went wrong.'} Nothing was saved.`,
      );
    },
  });

  return (
    <Sheet
      open
      onClose={onClose}
      title="New task"
      description="Add a task to the plan. The person you assign it to can update its status."
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="new-task-form" variant="primary" loading={create.isPending}>
            Create task
          </Button>
        </>
      }
    >
      <form
        id="new-task-form"
        noValidate
        onSubmit={(e) => {
          setFormError(null);
          void handleSubmit((v) => create.mutate(v))(e);
        }}
        className={styles.form}
      >
        {formError && (
          <Alert tone="error" title="The task was not created">
            {formError}
          </Alert>
        )}
        <Select label="Phase" required error={errors.phase?.message} {...register('phase')}>
          <option value="">Choose a phase</option>
          {PHASES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
        <Input
          label="Title"
          required
          autoComplete="off"
          error={errors.title?.message}
          {...register('title')}
        />
        <Textarea
          label="Description (optional)"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />
        <Input
          label="Due date"
          type="date"
          required
          error={errors.dueDate?.message}
          {...register('dueDate')}
        />
        <Select label="Assigned to" error={errors.assigneeId?.message} {...register('assigneeId')}>
          <option value="">Unassigned</option>
          {members.map((m) => (
            <option key={m.studentId} value={m.studentId}>
              {m.name}
            </option>
          ))}
        </Select>
      </form>
    </Sheet>
  );
}
