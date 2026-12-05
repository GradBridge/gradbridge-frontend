import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Plus } from 'lucide-react';
import { Badge, Button, EmptyState, Tabs } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { adminApi, eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import type { AppEvent, EventType } from '@/types';
import { EventDetail } from './EventDetail';
import { NewEventSheet } from './NewEventSheet';

const TAB_PARAM: Record<EventType, string> = { defense: 'defense', job_fair: 'job-fairs' };

/** Upcoming events first (soonest first), then past ones (most recent first). */
function ordered(events: AppEvent[], now = new Date()): AppEvent[] {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const upcoming = events
    .filter((e) => new Date(e.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = events
    .filter((e) => new Date(e.date) < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...past];
}

export default function Events() {
  const [params, setParams] = useSearchParams();
  const type: EventType = params.get('tab') === TAB_PARAM.job_fair ? 'job_fair' : 'defense';
  const selectedId = params.get('event');
  const [creating, setCreating] = useState(false);

  const events = useQuery({ queryKey: qk.events.all, queryFn: () => eventsApi.listEvents() });
  const projects = useQuery({
    queryKey: qk.admin.projects,
    queryFn: () => adminApi.listAllProjects(),
  });
  const companies = useQuery({
    queryKey: qk.admin.companies(),
    queryFn: () => adminApi.listCompanies(),
  });

  const open = (nextType: EventType, id?: string) =>
    setParams(
      {
        ...(nextType === 'defense' ? {} : { tab: TAB_PARAM[nextType] }),
        ...(id ? { event: id } : {}),
      },
      { replace: true },
    );

  const inTab = useMemo(
    () => ordered((events.data ?? []).filter((e) => e.type === type)),
    [events.data, type],
  );
  const selected = inTab.find((e) => e.id === selectedId) ?? null;

  const panel = () => {
    if (events.isPending || projects.isPending || companies.isPending)
      return <LoadingState variant="list" />;
    if (events.isError || projects.isError || companies.isError) {
      const failed = events.isError ? events : projects.isError ? projects : companies;
      return (
        <ErrorState
          error={failed.error}
          onRetry={() => void failed.refetch()}
          retrying={failed.isRefetching}
        />
      );
    }
    if (inTab.length === 0)
      return (
        <EmptyState
          icon={<CalendarDays size={28} />}
          title={type === 'defense' ? 'No defense sessions yet' : 'No job fairs yet'}
          description={
            type === 'defense'
              ? 'Create a session so teams can defend and companies can preview projects.'
              : 'Create a job fair so companies can book time slots.'
          }
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              New event
            </Button>
          }
        />
      );
    return (
      <MasterDetail
        hasSelection={!!selected}
        onBack={() => open(type)}
        backLabel="Back to events"
        list={
          <DataList
            label={type === 'defense' ? 'Defense sessions' : 'Job fairs'}
            selectedId={selectedId}
            onSelect={(id) => open(type, id)}
            items={inTab.map((e) => ({
              id: e.id,
              title: e.title,
              subtitle: `${formatDate(e.date)} · ${e.location}`,
              meta: e.openToCompanies ? <Badge tone="info">Open to companies</Badge> : undefined,
            }))}
          />
        }
        detail={
          selected && (
            <EventDetail
              key={selected.id}
              event={selected}
              projects={projects.data}
              companies={companies.data}
            />
          )
        }
        placeholder={<p className="caption">Choose an event to see its projects and QR codes.</p>}
      />
    );
  };

  return (
    <div className="page">
      <PageHeader
        title="Events"
        description="Defense sessions and job fairs."
        action={
          <Button
            variant="primary"
            leftIcon={<Plus size={18} aria-hidden="true" />}
            onClick={() => setCreating(true)}
          >
            New event
          </Button>
        }
      />
      <Tabs
        label="Kinds of event"
        value={type === 'defense' ? 'defense' : 'job-fairs'}
        onChange={(id) => open(id === 'job-fairs' ? 'job_fair' : 'defense')}
        tabs={[
          { id: 'defense', label: 'Defense sessions', content: panel() },
          { id: 'job-fairs', label: 'Job fairs', content: panel() },
        ]}
      />
      <NewEventSheet
        open={creating}
        onClose={() => setCreating(false)}
        projects={projects.data ?? []}
        onCreated={(ev) => open(ev.type, ev.id)}
      />
    </div>
  );
}
