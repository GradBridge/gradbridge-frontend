import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Input, Radio, RadioGroup, Sheet, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { doctorApi } from '@/services/api';
import { isAppError, type AdminProjectRow, type DefenseResult } from '@/types';
import styles from '../Projects.module.css';

/**
 * Record a defense on behalf of the supervisor.
 * NOTE: task 3.6 (doctor Defense results) is meant to share one component with this screen. It did not exist
 * when 5.5 was built and features cannot import from each other, so this is the admin's own copy: when 3.6
 * ships a shared component under `components/`, replace this file with it (same props).
 */
export interface RecordDefenseSheetProps {
  project: AdminProjectRow | null;
  onClose: () => void;
  onRecorded: () => void;
}

const RESULTS: Array<{ value: DefenseResult['result']; label: string; description: string }> = [
  { value: 'passed', label: 'Passed', description: 'The team can go on to publish its project.' },
  {
    value: 'passed_with_notes',
    label: 'Passed with notes',
    description: 'The team passed and should read the notes before publishing.',
  },
  {
    value: 'failed',
    label: 'Failed',
    description: 'The result is recorded; the team cannot publish this project.',
  },
];

const NEXT_STEPS = [
  'The project status changes to Defended.',
  'The submitted version of the project is frozen.',
  'Notifications held until the defense are released to the team.',
  'The team is asked to complete the Upload Wizard to publish.',
];

const today = () => new Date().toISOString().slice(0, 10);

export function RecordDefenseSheet({ project, onClose, onRecorded }: RecordDefenseSheetProps) {
  return (
    <Sheet
      open={!!project}
      onClose={onClose}
      title={project ? `Record defense: ${project.name}` : 'Record defense'}
      description={
        project ? `${project.teamName} · supervised by ${project.supervisorName}` : undefined
      }
    >
      {project && (
        <Form key={project.id} project={project} onClose={onClose} onRecorded={onRecorded} />
      )}
    </Sheet>
  );
}

function Form({
  project,
  onClose,
  onRecorded,
}: {
  project: AdminProjectRow;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const toast = useToast();
  const [date, setDate] = useState(today());
  const [result, setResult] = useState<DefenseResult['result'] | ''>('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'date' | 'result' | 'notes', string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const record = useMutation({
    mutationFn: () =>
      doctorApi.recordDefense(project.id, {
        result: result as DefenseResult['result'],
        notes,
        date: new Date(`${date}T12:00:00`).toISOString(),
      }),
    onSuccess: () => {
      toast.success(`Defense recorded for ${project.name}.`);
      onRecorded();
      onClose();
    },
    onError: (e) => {
      if (isAppError(e) && e.details?.field === 'notes') setErrors({ notes: e.message });
      else setFormError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.');
    },
  });

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const next: typeof errors = {};
    if (!date) next.date = 'Choose the date of the defense.';
    if (!result) next.result = 'Choose a result.';
    if (!notes.trim()) next.notes = 'Add a short note about the defense.';
    setErrors(next);
    if (Object.keys(next).length === 0) record.mutate();
  };

  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <Input
        label="Date of the defense"
        type="date"
        value={date}
        max={today()}
        onChange={(e) => setDate(e.target.value)}
        error={errors.date}
        required
      />
      <RadioGroup legend="Result" error={errors.result} required>
        {RESULTS.map((r) => (
          <Radio
            key={r.value}
            name="defense-result"
            value={r.value}
            label={r.label}
            description={r.description}
            variant="card"
            checked={result === r.value}
            onChange={() => setResult(r.value)}
          />
        ))}
      </RadioGroup>
      <Textarea
        label="Notes"
        hint="What the team should know: strengths, and what to improve."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        error={errors.notes}
        required
      />
      <section aria-labelledby="what-next" className={styles.next}>
        <h3 id="what-next">What happens next</h3>
        <ol>
          {NEXT_STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
      {formError && (
        <Alert tone="error" title="Could not record the defense">
          {formError}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={record.isPending}>
          Record defense
        </Button>
        <Button onClick={onClose} disabled={record.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
