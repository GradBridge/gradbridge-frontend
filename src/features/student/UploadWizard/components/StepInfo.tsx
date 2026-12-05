import { useFieldArray, useFormContext } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { READINESS_LABEL } from '@/utils/strings';
import type { Values } from './schema';
import styles from '../UploadWizard.module.css';

export function StepInfo() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Values>();
  const results = useFieldArray({ control, name: 'results' });
  const resultsError = errors.results?.message ?? errors.results?.root?.message;

  return (
    <div className={styles.stack}>
      <Textarea
        label="The problem"
        required
        rows={4}
        hint="Who has the problem, and why does it matter? At least 20 characters."
        error={errors.problem?.message}
        {...register('problem')}
      />
      <Textarea
        label="Your solution"
        required
        rows={4}
        hint="What did you build and how does it solve the problem?"
        error={errors.solution?.message}
        {...register('solution')}
      />

      <fieldset
        className={styles.fieldset}
        aria-describedby={resultsError ? 'results-error' : undefined}
      >
        <legend className={styles.legend}>
          Results<span aria-hidden="true"> *</span>
          <span className="sr-only"> (required, at least one)</span>
        </legend>
        <p className="caption">Short measurable outcomes, for example “Wait time” and “−35%”.</p>
        {results.fields.map((f, i) => (
          <div key={f.id} className={styles.resultRow}>
            <Input label={`Result ${i + 1} label`} {...register(`results.${i}.label`)} />
            <Input label={`Result ${i + 1} value`} {...register(`results.${i}.value`)} />
            {results.fields.length > 1 && (
              <Button
                iconOnly
                variant="tertiary"
                aria-label={`Remove result ${i + 1}`}
                onClick={() => results.remove(i)}
              >
                <X size={18} aria-hidden="true" />
              </Button>
            )}
          </div>
        ))}
        {resultsError && (
          <p id="results-error" className={styles.error}>
            <span aria-hidden="true">⚠ </span>
            {resultsError}
          </p>
        )}
        {results.fields.length < 5 && (
          <div>
            <Button
              variant="secondary"
              leftIcon={<Plus size={18} aria-hidden="true" />}
              onClick={() => results.append({ label: '', value: '' })}
            >
              Add a result
            </Button>
          </div>
        )}
      </fieldset>

      <Input
        label="Technologies"
        required
        hint="Separate with commas, for example React, Node.js, PostgreSQL."
        error={errors.technologies?.message}
        {...register('technologies')}
      />
      <div className={styles.two}>
        <Select label="Field" required {...register('field')}>
          <option value="AI">AI</option>
          <option value="Web">Web</option>
          <option value="Data">Data</option>
          <option value="IoT">IoT</option>
        </Select>
        <Select label="Readiness" required hint="How far along is it?" {...register('readiness')}>
          {Object.entries(READINESS_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
