import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Button, Card, Input } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useCompanyStatus } from '@/hooks/useCompanyStatus';
import { useToast } from '@/hooks/useToast';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Company } from '@/types';
import { formatDate } from '@/utils/format';
import styles from './Verification.module.css';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the company name.'),
  workEmail: z.string().trim().email('Enter a valid work email.'),
  registrationNumber: z.string().trim().min(1, 'Enter the registration number.'),
  website: z.string().trim().min(1, 'Enter the company website.'),
  jobFairs: z.string(),
});
type Values = z.infer<typeof schema>;

const EXPLAIN: Record<Company['status'], string> = {
  unverified:
    'The college has not finished checking your company yet. You can browse projects, but showing interest, posting challenges and booking job-fair slots are locked.',
  verified:
    'The college checked your company. You can show interest in projects, post challenges and book job-fair slots. You still never see student contact details: the college arranges every contact.',
  rejected:
    'The college could not verify your company with the details provided. Check them below and send them again.',
};

function Form({ company }: { company: Company }) {
  const qc = useQueryClient();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: company.name,
      workEmail: company.workEmail,
      registrationNumber: company.registrationNumber,
      website: company.website,
      jobFairs: company.jobFairs.join(', '),
    },
  });
  const save = useMutation({
    mutationFn: (v: Values) =>
      companiesApi.submitVerification({
        name: v.name,
        workEmail: v.workEmail,
        registrationNumber: v.registrationNumber,
        website: v.website,
        jobFairs: v.jobFairs
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.verification });
      toast.success('Details sent', 'The college will review them.');
    },
    onError: (e) =>
      toast.error(
        'Could not send your details',
        isAppError(e) ? e.message : 'Nothing was changed.',
      ),
  });
  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={handleSubmit((v) => save.mutate(v))}
      aria-labelledby="edit-h"
    >
      <h2 id="edit-h">Edit and send again</h2>
      <Input label="Company name" required error={errors.name?.message} {...register('name')} />
      <Input
        label="Work email"
        type="email"
        required
        hint="Its domain must match your company website."
        error={errors.workEmail?.message}
        {...register('workEmail')}
      />
      <Input
        label="Registration number"
        required
        error={errors.registrationNumber?.message}
        {...register('registrationNumber')}
      />
      <Input label="Website" required error={errors.website?.message} {...register('website')} />
      <Input
        label="Job fairs you attended"
        hint="Separate names with commas. Optional."
        error={errors.jobFairs?.message}
        {...register('jobFairs')}
      />
      <div>
        <Button variant="primary" type="submit" loading={save.isPending}>
          Send details to the college
        </Button>
      </div>
    </form>
  );
}

export default function Verification() {
  const q = useCompanyStatus();
  if (q.isPending) return <LoadingState />;
  if (q.isError || !q.company)
    return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const c = q.company;
  return (
    <div className="page">
      <PageHeader
        title="Verification"
        meta={<StatusBadge kind="company" value={c.status} />}
        description="The college checks every company before it can contact student teams."
      />
      <Alert
        tone={c.status === 'verified' ? 'success' : c.status === 'rejected' ? 'error' : 'warning'}
        title={`Status: ${c.status === 'verified' ? 'Verified' : c.status === 'rejected' ? 'Rejected' : 'Unverified'}`}
      >
        {EXPLAIN[c.status]}
      </Alert>
      <Card header="What the college checks">
        <dl className={styles.dl}>
          <dt>Work email domain</dt>
          <dd>{c.domain}</dd>
          <dt>Registration number</dt>
          <dd>{c.registrationNumber || 'Not provided'}</dd>
          <dt>Website</dt>
          <dd>{c.website || 'Not provided'}</dd>
          <dt>Job fairs attended</dt>
          <dd>{c.jobFairs.length ? c.jobFairs.join(', ') : 'None listed'}</dd>
          {c.verifiedAt && (
            <>
              <dt>Verified on</dt>
              <dd>{formatDate(c.verifiedAt)}</dd>
            </>
          )}
        </dl>
      </Card>
      {c.status !== 'verified' && (
        <Form key={`${c.registrationNumber}-${c.website}-${c.name}`} company={c} />
      )}
    </div>
  );
}
