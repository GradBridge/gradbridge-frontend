import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Input, Select, Sheet, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { doctorApi } from '@/services/api';
import { isAppError } from '@/types';
import styles from './RecordDefenseSheet.module.css';

export interface DefenseTarget {
  projectId: string;
  projectName: string;
  teamName: string;
}

const schema = z.object({
  date: z.string().min(1, 'Choose the defense date.'),
  result: z.enum(['passed', 'passed_with_notes', 'failed']),
  notes: z.string().trim().min(1, 'Add a short note about the defense.'),
});
type Values = z.infer<typeof schema>;

const NEXT_STEPS = [
  'The project status becomes Defended.',
  'A snapshot of the submitted work is frozen.',
  'Held notifications are released.',
  'The team is asked to complete the Upload Wizard.',
];

/**
 * "Record defense" sheet. Shared by the doctor (3.6) and the admin (5.5) so both record a defense the same way.
 * Only `submitted` projects can be recorded (the service refuses anything else).
 */
export function RecordDefenseSheet({
  target,
  onClose,
}: {
  target: DefenseTarget | null;
  onClose: () => void;
}) {
  return target ? <Form target={target} onClose={onClose} /> : null;
}

function Form({ target, onClose }: { target: DefenseTarget; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { date: new Date().toISOString().slice(0, 10), result: 'passed', notes: '' },
  });
  const save = useMutation({
    mutationFn: (v: Values) =>
      doctorApi.recordDefense(target.projectId, {
        date: new Date(v.date).toISOString(),
        result: v.result,
        notes: v.notes.trim(),
      }),
    onSuccess: async () => {
      // everything that lists projects or defenses
      await qc.invalidateQueries();
      toast.success('Defense recorded', `${target.projectName} is now Defended. The team can complete the Upload Wizard.`);
      onClose();
    },
    onError: (e) => toast.error('Could not record the defense', isAppError(e) ? e.message : 'Nothing was changed.'),
  });

  return (
    <Sheet
      open
      onClose={onClose}
      title="Record defense"
      description={`${target.teamName} · ${target.projectName}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="defense-form" loading={save.isPending}>
            Save defense result
          </Button>
        </>
      }
    >
      <form id="defense-form" noValidate className={styles.form} onSubmit={handleSubmit((v) => save.mutate(v))}>
        <Input label="Defense date" type="date" required error={errors.date?.message} {...register('date')} />
        <Select label="Result" required error={errors.result?.message} {...register('result')}>
          <option value="passed">Passed</option>
          <option value="passed_with_notes">Passed with notes</option>
          <option value="failed">Failed</option>
        </Select>
        <Textarea label="Notes" required error={errors.notes?.message} {...register('notes')} />
        <section aria-labelledby="next-steps">
          <h3 id="next-steps">What happens next</h3>
          <ol className={styles.steps}>
            {NEXT_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      </form>
    </Sheet>
  );
}
