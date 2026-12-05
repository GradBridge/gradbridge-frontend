import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Stepper } from '@/components/ui';
import { ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Project, type TeamDetail } from '@/types';
import { formatTime } from '@/utils/format';
import {
  schema,
  STEPS,
  STEP_FIELDS,
  stepOfField,
  toDraftPatch,
  toInput,
  toValues,
  type StepNo,
  type Values,
} from './schema';
import { StepFiles } from './StepFiles';
import { StepInfo } from './StepInfo';
import { StepPrivacy } from './StepPrivacy';
import { StepReview } from './StepReview';
import styles from '../UploadWizard.module.css';

export function Wizard({ team, project }: { team: TeamDetail; project: Project }) {
  const draft = useQuery({
    queryKey: qk.projects.draft(project.id),
    queryFn: () => projectsApi.getDraft(project.id),
  });
  if (draft.isPending) return <LoadingState variant="page" />;
  if (draft.isError) return <ErrorState error={draft.error} onRetry={() => void draft.refetch()} />;
  return <WizardForm team={team} project={project} draft={draft.data} />;
}

function WizardForm({
  team,
  project,
  draft,
}: {
  team: TeamDetail;
  project: Project;
  draft: Awaited<ReturnType<typeof projectsApi.getDraft>>;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const methods = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(draft, project),
  });
  const { trigger, getValues, setFocus, setError, formState } = methods;

  const urlStep = Number(params.get('step'));
  const step = (urlStep >= 1 && urlStep <= 4 ? urlStep : (draft?.step ?? 1)) as StepNo;
  const [savedAt, setSavedAt] = useState<string | undefined>(draft?.savedAt);
  const [saveError, setSaveError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [step]);

  const save = useMutation({
    mutationFn: (n: StepNo) => projectsApi.saveDraft(project.id, toDraftPatch(getValues(), n)),
    onSuccess: (d) => {
      setSavedAt(d.savedAt);
      setSaveError(false);
      qc.setQueryData(qk.projects.draft(project.id), d);
    },
    onError: () => setSaveError(true),
  });

  const goTo = async (n: StepNo) => {
    await save.mutateAsync(n).catch(() => undefined); // a failed autosave must never block navigation
    setParams({ step: String(n) });
  };

  // RHF focuses the first invalid registered field itself; the results group has no single field
  const focusResultsIfOnlyError = () => {
    const errs = methods.formState.errors;
    if (errs.results && Object.keys(errs).length === 1) setFocus('results.0.label');
  };

  const next = async () => {
    const ok = await trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (!ok) {
      focusResultsIfOnlyError();
      return;
    }
    await goTo((step + 1) as StepNo);
  };

  const submit = useMutation({
    mutationFn: () => projectsApi.submitWizard(project.id, toInput(getValues())),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.workspace });
      void qc.invalidateQueries({ queryKey: qk.projects.draft(project.id) });
      toast.success('Sent for review', `${team.supervisorName} was notified.`);
    },
    onError: (e) => {
      const field = isAppError(e) ? (e.details?.field as keyof Values | undefined) : undefined;
      if (field && field in getValues()) {
        setError(field, { message: e.message });
        setParams({ step: String(stepOfField(field)) });
      }
    },
  });

  const send = async () => {
    const ok = await trigger();
    if (!ok) {
      const bad = Object.keys(formState.errors)[0] ?? Object.keys(methods.formState.errors)[0];
      const n = bad ? stepOfField(bad) : 1;
      if (n !== step) setParams({ step: String(n) });
      else focusResultsIfOnlyError();
      return;
    }
    submit.mutate();
  };

  const serverMsg =
    submit.isError && !(isAppError(submit.error) && submit.error.details?.field)
      ? submit.error
      : null;
  const busy = save.isPending || submit.isPending;

  return (
    <FormProvider {...methods}>
      <div className={styles.wizard}>
        <Stepper steps={[...STEPS]} current={step - 1} label="Publishing steps" />
        <form onSubmit={(e) => e.preventDefault()} noValidate className={styles.card}>
          <h2 ref={heading} tabIndex={-1} className={styles.stepTitle}>
            Step {step} of 4: {STEPS[step - 1].label}
          </h2>
          {step === 1 && <StepInfo />}
          {step === 2 && <StepFiles />}
          {step === 3 && <StepPrivacy />}
          {step === 4 && (
            <StepReview onEdit={(n) => void save.mutateAsync(n).catch(() => undefined)} />
          )}

          {serverMsg && (
            <Alert tone="error" title="Not sent for review">
              {serverMsg instanceof Error ? serverMsg.message : 'Something went wrong.'} Your
              answers are still here.
            </Alert>
          )}
          {saveError && (
            <Alert tone="warning" title="Draft not saved">
              We could not save your draft just now. Your answers are still on this page.
            </Alert>
          )}

          <div className={styles.footer}>
            <div className={styles.footerButtons}>
              {step > 1 && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void goTo((step - 1) as StepNo)}
                >
                  Back
                </Button>
              )}
              <Button variant="tertiary" loading={save.isPending} onClick={() => save.mutate(step)}>
                Save draft
              </Button>
              {step < 4 ? (
                <Button variant="primary" disabled={busy} onClick={() => void next()}>
                  Next
                </Button>
              ) : (
                <Button variant="primary" loading={submit.isPending} onClick={() => void send()}>
                  Submit for review
                </Button>
              )}
            </div>
            <p role="status" className="caption">
              {savedAt ? `Draft saved at ${formatTime(savedAt)}.` : 'Nothing saved yet.'}
            </p>
          </div>
        </form>
      </div>
    </FormProvider>
  );
}
