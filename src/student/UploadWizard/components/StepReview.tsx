import { Link } from 'react-router-dom';
import { useFormContext } from 'react-hook-form';
import { Checkbox } from '@/components/ui';
import { paths } from '@/routes/paths';
import { FIELD_LABEL, READINESS_LABEL } from '@/utils/strings';
import { PRIVACY_COPY, splitTech, STEPS, type StepNo, type Values } from './schema';
import { visibilityText } from './StepFiles';
import styles from '../UploadWizard.module.css';
import type { PrivacyLevel } from '@/types';

export interface SummaryData {
  problem: string;
  solution: string;
  results: Array<{ label: string; value: string }>;
  technologies: string[];
  field: keyof typeof FIELD_LABEL;
  readiness: keyof typeof READINESS_LABEL;
  evidence: Array<{ id: string; kind: string; label: string; allowed: boolean }>;
  privacy: PrivacyLevel | '';
}

/** Everything the person is about to send. Edit links are real links to the right step. */
export function Summary({
  data,
  onEdit,
}: {
  data: SummaryData;
  /** When given, every section gets an Edit link to its step. */
  onEdit?: (step: StepNo) => void;
}) {
  const edit = (step: StepNo, what: string) =>
    onEdit && (
      <Link to={paths.student.publish(step)} className={styles.edit} onClick={() => onEdit(step)}>
        Edit <span className="sr-only">{what}</span>
      </Link>
    );
  return (
    <div className={styles.summary}>
      <section aria-labelledby="s-info">
        <div className={styles.sumHead}>
          <h3 id="s-info">Information</h3>
          {edit(1, 'information')}
        </div>
        <dl className={styles.dl}>
          <dt>Problem</dt>
          <dd>{data.problem}</dd>
          <dt>Solution</dt>
          <dd>{data.solution}</dd>
          <dt>Results</dt>
          <dd>
            {data.results
              .filter((r) => r.label.trim())
              .map((r) => `${r.label}: ${r.value}`)
              .join(' · ')}
          </dd>
          <dt>Technologies</dt>
          <dd>{data.technologies.join(', ')}</dd>
          <dt>Field and readiness</dt>
          <dd>
            {FIELD_LABEL[data.field]} · {READINESS_LABEL[data.readiness]}
          </dd>
        </dl>
      </section>
      <section aria-labelledby="s-files">
        <div className={styles.sumHead}>
          <h3 id="s-files">Links</h3>
          {edit(2, 'links and files')}
        </div>
        {data.evidence.length === 0 ? (
          <p className="caption">No links added.</p>
        ) : (
          <ul className={styles.plain}>
            {data.evidence.map((e) => (
              <li key={e.id}>
                {e.label} · {visibilityText(e.allowed)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="s-priv">
        <div className={styles.sumHead}>
          <h3 id="s-priv">Privacy</h3>
          {edit(3, 'privacy level')}
        </div>
        <p>
          {data.privacy ? (
            <>
              <strong>{PRIVACY_COPY[data.privacy].title}.</strong> {PRIVACY_COPY[data.privacy].text}
            </>
          ) : (
            'Not chosen yet.'
          )}
        </p>
      </section>
    </div>
  );
}

export function StepReview({ onEdit }: { onEdit: (step: StepNo) => void }) {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<Values>();
  const v = watch();
  return (
    <div className={styles.stack}>
      <p className="caption">
        Check everything before you send it. Step names: {STEPS.map((s) => s.label).join(', ')}.
      </p>
      <Summary
        onEdit={onEdit}
        data={{
          problem: v.problem,
          solution: v.solution,
          results: v.results,
          technologies: splitTech(v.technologies),
          field: v.field,
          readiness: v.readiness,
          evidence: v.evidence,
          privacy: v.privacy as PrivacyLevel | '',
        }}
      />
      <Checkbox
        label="I agree to publish this project. My supervisor will review it, and I understand who can see it at the privacy level I chose."
        error={errors.consent?.message}
        {...register('consent')}
      />
    </div>
  );
}
