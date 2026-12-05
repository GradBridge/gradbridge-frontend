import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Radio, RadioGroup } from '@/components/ui';
import { ConfirmDialog, PageHeader, StatusBadge } from '@/components/patterns';
import { useToast } from '@/hooks/useToast';
import { projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import {
  isAppError,
  PRIVACY_LEVELS,
  type PrivacyLevel,
  type Project,
  type TeamDetail,
} from '@/types';
import styles from '../Privacy.module.css';

export const COPY: Record<PrivacyLevel, { title: string; text: string }> = {
  public: {
    title: 'Public',
    text: 'Anyone can find and read it, including visitors who are not logged in.',
  },
  college_only: {
    title: 'College only',
    text: 'Only logged-in students and doctors of the college can see it.',
  },
  companies_after_approval: {
    title: 'Companies after approval',
    text: 'Students, doctors and verified companies can see it. Companies never see your contact details.',
  },
  private: {
    title: 'Private',
    text: 'Only your team, your supervisor and the college can see it. It is not listed.',
  },
};

const EDITABLE = ['defended', 'pending_approval', 'published', 'rejected'];

export function Manager({
  team,
  project,
  isLeader,
}: {
  team: TeamDetail;
  project: Project;
  isLeader: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [, setParams] = useSearchParams();
  const [local, setLocal] = useState<Project>();
  const [choice, setChoice] = useState<PrivacyLevel>(project.privacy);
  const [confirm, setConfirm] = useState(false);
  const p = local ?? project;
  const done = (next: Project) => {
    setLocal(next);
    qc.setQueryData(qk.projects.record(next.id), next);
    void qc.invalidateQueries({ queryKey: qk.projects.all }); // public lists change right away
    void qc.invalidateQueries({ queryKey: qk.workspace });
  };

  const save = useMutation({
    mutationFn: () => projectsApi.setPrivacy(p.id, choice),
    onSuccess: (next) => {
      done(next);
      toast.success(
        'Privacy updated',
        `Your project is now ${COPY[next.privacy].title.toLowerCase()}.`,
      );
    },
  });
  const withdraw = useMutation({
    mutationFn: () => projectsApi.withdrawProject(p.id),
    onSuccess: (next) => {
      done(next);
      setParams({ project: next.id }, { replace: true }); // keeps this page working after the workspace forgets it
      toast.success('Project withdrawn', 'It is no longer shown in any public list.');
    },
  });

  const header = (
    <PageHeader
      title="Privacy settings"
      description={`${team.name} · ${p.name}`}
      meta={<StatusBadge kind="project" value={p.status} />}
    />
  );

  if (p.status === 'withdrawn')
    return (
      <div className="page">
        {header}
        <Alert tone="success" title="Project withdrawn">
          This project is no longer shown to anyone outside your team, your supervisor and the
          college.
        </Alert>
      </div>
    );
  if (!EDITABLE.includes(p.status))
    return (
      <div className="page">
        {header}
        <Alert tone="info" title="Privacy settings open after your defense">
          Until then your project is private. You will choose who sees it when you publish.
        </Alert>
      </div>
    );

  const changed = choice !== p.privacy;
  const published = p.status === 'published';
  return (
    <div className="page">
      {header}
      <Card>
        <p className={styles.currentLabel}>Current level</p>
        <p className={styles.current}>
          <strong>{COPY[p.privacy].title}.</strong> {COPY[p.privacy].text}
        </p>
        {!published && (
          <p className="caption">
            Your project is not published yet. This is the level it will have once it is approved.
          </p>
        )}
      </Card>

      {!isLeader && (
        <Alert tone="info" title="Only your team leader can change this">
          You can see the current level above. Ask your leader if it should change.
        </Alert>
      )}

      {isLeader && (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            if (changed) save.mutate();
          }}
        >
          <RadioGroup
            legend="Who can see your project?"
            hint={published ? 'Changes apply immediately to the public project lists.' : undefined}
          >
            {PRIVACY_LEVELS.map((l) => (
              <Radio
                key={l}
                variant="card"
                name="privacy"
                value={l}
                label={COPY[l].title}
                description={COPY[l].text}
                checked={choice === l}
                onChange={() => setChoice(l)}
              />
            ))}
          </RadioGroup>
          {save.isError && (
            <Alert tone="error" title="Privacy not changed">
              {isAppError(save.error) ? save.error.message : 'Something went wrong.'} The level is
              still {COPY[p.privacy].title.toLowerCase()}.
            </Alert>
          )}
          <div className={styles.saveRow}>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!changed}>
              Save privacy level
            </Button>
            {!changed && <span className="caption">Choose a different level to save.</span>}
          </div>
        </form>
      )}

      {isLeader && (
        <section aria-labelledby="danger" className={styles.danger}>
          <div>
            <h2 id="danger" className={styles.dangerTitle}>
              Withdraw this project
            </h2>
            <p className={styles.dangerText}>
              It disappears from every public list right away. Your team and supervisor are
              notified.
            </p>
          </div>
          <Button variant="secondary" className={styles.withdraw} onClick={() => setConfirm(true)}>
            Withdraw project
          </Button>
        </section>
      )}
      {withdraw.isError && (
        <Alert tone="error" title="Project not withdrawn">
          {isAppError(withdraw.error) ? withdraw.error.message : 'Something went wrong.'}
        </Alert>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Withdraw this project?"
        description="It is removed from every public list immediately, and your team and supervisor are notified. You cannot publish it again from here."
        confirmLabel="Withdraw project"
        onConfirm={async () => {
          await withdraw.mutateAsync();
        }}
      />
    </div>
  );
}
