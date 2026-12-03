import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { Alert, Button, Card, EmptyState, Input, Radio } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useCompanyStatus } from '@/hooks/useCompanyStatus';
import { useToast } from '@/hooks/useToast';
import { eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type AppEvent } from '@/types';
import { formatDate } from '@/utils/format';
import { paths } from '@/routes/paths';
import styles from './JobFairs.module.css';

function SlotPicker({
  event,
  companyId,
  canBook,
}: {
  event: AppEvent;
  companyId: string;
  canBook: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const mine = event.slots.find((s) => s.companyId === companyId);
  const [slotId, setSlotId] = useState('');
  const done = () => qc.invalidateQueries({ queryKey: qk.events.all });
  const book = useMutation({
    mutationFn: () => eventsApi.reserveSlot(event.id, slotId),
    onSuccess: async () => {
      await done();
      setSlotId('');
      toast.success('Slot booked', `You are booked for ${event.title}.`);
    },
    onError: (e) => {
      void done(); // the slot may have been taken meanwhile: show the fresh list
      toast.error('Could not book this slot', isAppError(e) ? e.message : 'Nothing was changed.');
    },
  });
  const release = useMutation({
    mutationFn: () => eventsApi.releaseSlot(event.id, mine!.id),
    onSuccess: async () => {
      await done();
      toast.success('Slot released');
    },
    onError: (e) =>
      toast.error('Could not release the slot', isAppError(e) ? e.message : 'Nothing was changed.'),
  });

  return (
    <Card header={`${event.title} · ${formatDate(event.date)}`}>
      <p className="caption">{event.location}</p>
      {mine && (
        <Alert
          tone="success"
          title={`You are booked at ${mine.time}`}
          action={
            <Button variant="tertiary" onClick={() => release.mutate()} loading={release.isPending}>
              Release slot
            </Button>
          }
        >
          The college will confirm the details with you.
        </Alert>
      )}
      <form
        className={styles.slots}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (slotId) book.mutate();
        }}
      >
        <fieldset className={styles.fieldset} disabled={!canBook || !!mine}>
          <legend>Choose a time slot</legend>
          {event.slots.map((s) => {
            const taken = !!s.companyId && s.companyId !== companyId;
            return (
              <Radio
                key={s.id}
                name={`slot-${event.id}`}
                value={s.id}
                label={taken ? `${s.time} (taken)` : s.time}
                disabled={taken}
                checked={slotId === s.id || (!!mine && mine.id === s.id)}
                onChange={() => setSlotId(s.id)}
              />
            );
          })}
        </fieldset>
        {!mine && (
          <div>
            <Button
              variant="primary"
              type="submit"
              disabled={!canBook || !slotId}
              loading={book.isPending}
            >
              Book slot
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}

function ScanHelper() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  return (
    <section aria-labelledby="scan-h" className={styles.section}>
      <h2 id="scan-h">Scan a QR code</h2>
      <p className="caption">
        At a defense, scan the project's QR code with your phone. If the camera is not available,
        type the code under the QR here.
      </p>
      <form
        className={styles.scan}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!token.trim()) return setError('Enter the code printed under the QR.');
          navigate(paths.company.preview(token.trim()));
        }}
      >
        <Input
          label="QR code"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          error={error}
          autoComplete="off"
        />
        <Button variant="secondary" type="submit">
          Open preview
        </Button>
      </form>
    </section>
  );
}

export default function JobFairs() {
  const { company, isVerified } = useCompanyStatus();
  const query = useQuery({ queryKey: qk.events.all, queryFn: eventsApi.listEvents });
  return (
    <div className="page">
      <PageHeader
        title="Job fairs"
        description="Book one time slot at a job fair, and preview projects at defense sessions."
      />
      {company && !isVerified && (
        <Alert tone="warning" title="Verification needed">
          Only verified companies can book slots or use QR previews.
        </Alert>
      )}
      <QueryState
        query={query}
        loading="cards"
        isEmpty={(d) => d.filter((e) => e.type === 'job_fair').length === 0}
        empty={
          <EmptyState
            icon={<CalendarDays size={28} />}
            title="No job fairs open for booking"
            description="When the college opens a job fair to companies, its slots appear here."
          />
        }
      >
        {(events) => (
          <div className={styles.stack}>
            {events
              .filter((e) => e.type === 'job_fair')
              .map((e) => (
                <SlotPicker
                  key={e.id}
                  event={e}
                  companyId={company?.id ?? ''}
                  canBook={isVerified}
                />
              ))}
          </div>
        )}
      </QueryState>
      <ScanHelper />
    </div>
  );
}
