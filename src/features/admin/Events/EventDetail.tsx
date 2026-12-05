import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Select,
  Switch,
  Table,
  buttonStyles,
  type Column,
} from '@/components/ui';
import { StatusBadge } from '@/components/patterns';
import { useToast } from '@/hooks/useToast';
import { eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { paths } from '@/routes/paths';
import { formatDate } from '@/utils/format';
import { qrSvg } from './qr';
import { QrCode } from './QrCode';
import {
  isAppError,
  type AdminProjectRow,
  type AppEvent,
  type CompanyRow,
  type JobFairSlot,
} from '@/types';
import styles from './Events.module.css';

export interface EventDetailProps {
  event: AppEvent;
  projects: AdminProjectRow[];
  companies: CompanyRow[];
}

/** Projects that can still be added: not yet defended for a defense session, published for a job fair. */
export function eligibleProjects(event: AppEvent, projects: AdminProjectRow[]): AdminProjectRow[] {
  const inEvent = new Set(event.projects.map((p) => p.projectId));
  return projects.filter(
    (p) =>
      !inEvent.has(p.id) &&
      (event.type === 'defense'
        ? p.status === 'in_progress' || p.status === 'submitted'
        : p.status === 'published'),
  );
}

const previewUrl = (token: string) => `${window.location.origin}${paths.company.preview(token)}`;

export function EventDetail({ event, projects, companies }: EventDetailProps) {
  const toast = useToast();
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [toAdd, setToAdd] = useState('');
  const byId = new Map(projects.map((p) => [p.id, p]));
  const companyName = (id: string | null) =>
    id ? (companies.find((c) => c.id === id)?.name ?? 'A company') : null;

  const refresh = () => {
    void client.invalidateQueries({ queryKey: qk.events.all });
    void client.invalidateQueries({ queryKey: ['admin'] });
  };
  const fail = (e: unknown) =>
    setError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.');

  const toggle = useMutation({
    mutationFn: (patch: { openToCompanies?: boolean; active?: boolean }) =>
      eventsApi.updateEvent(event.id, patch),
    onSuccess: (_e, patch) => {
      setError(null);
      toast.success(
        'openToCompanies' in patch
          ? patch.openToCompanies
            ? 'This event is now open to companies.'
            : 'This event is no longer open to companies.'
          : patch.active
            ? 'The session is live.'
            : 'The session is no longer live.',
      );
      refresh();
    },
    onError: fail,
  });
  const attend = useMutation({
    mutationFn: (v: { projectId: string; attended: boolean }) =>
      eventsApi.markAttendance(event.id, v.projectId, v.attended),
    onSuccess: () => {
      setError(null);
      refresh();
    },
    onError: fail,
  });
  const add = useMutation({
    mutationFn: (projectId: string) => eventsApi.addProjectToEvent(event.id, projectId),
    onSuccess: (_e, projectId) => {
      toast.success(`${byId.get(projectId)?.name ?? 'Project'} was added.`);
      setToAdd('');
      setError(null);
      refresh();
    },
    onError: fail,
  });

  const eligible = eligibleProjects(event, projects);
  const slotColumns: Column<JobFairSlot>[] = [
    { key: 'time', header: 'Time', rowHeader: true, render: (s) => s.time },
    {
      key: 'company',
      header: 'Booked by',
      render: (s) => companyName(s.companyId) ?? <span className="caption">Free</span>,
    },
  ];
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied.');
    } catch {
      toast.error('Could not copy', 'Select the link and copy it yourself.');
    }
  };

  return (
    <Card as="section" aria-labelledby={`ev-${event.id}`} className={styles.detail}>
      <div className={styles.head}>
        <h2 id={`ev-${event.id}`} className={styles.title}>
          {event.title}
        </h2>
        <StatusBadge kind="event" value={event.type} />
      </div>
      <p className="caption">
        {formatDate(event.date)} · {event.location}
      </p>

      <div className={styles.switches}>
        <Switch
          label="Open to companies"
          description="Verified companies can see this event and book a time."
          checked={event.openToCompanies}
          disabled={toggle.isPending}
          onChange={(v) => toggle.mutate({ openToCompanies: v })}
        />
        <Switch
          label="Session is live"
          description="Companies can open project previews from the QR codes."
          checked={event.active}
          disabled={toggle.isPending}
          onChange={(v) => toggle.mutate({ active: v })}
        />
      </div>

      {error && (
        <Alert tone="error" title="Could not finish">
          {error}
        </Alert>
      )}

      {event.type === 'job_fair' && (
        <section aria-labelledby={`slots-${event.id}`}>
          <h3 id={`slots-${event.id}`} className={styles.h3}>
            Time slots
          </h3>
          {event.slots.length === 0 ? (
            <p className="caption">No time slots yet.</p>
          ) : (
            <Table
              caption="Time slots"
              columns={slotColumns}
              rows={event.slots}
              rowKey={(s) => s.id}
            />
          )}
        </section>
      )}

      <section aria-labelledby={`projects-${event.id}`}>
        <div className={styles.sectionHead}>
          <h3 id={`projects-${event.id}`} className={styles.h3}>
            Projects ({event.projects.length})
          </h3>
          {event.projects.length > 0 && (
            <Button
              leftIcon={<Printer size={18} aria-hidden="true" />}
              onClick={() => window.print()}
            >
              Print QR codes
            </Button>
          )}
        </div>

        {event.projects.length === 0 ? (
          <p className="caption">No projects yet. Add one below.</p>
        ) : (
          <ul
            className={`${styles.projects} ${styles.printArea}`}
            aria-label="Projects and QR codes"
          >
            {event.projects.map((ep) => {
              const p = byId.get(ep.projectId);
              const name = p?.name ?? 'Project';
              const url = previewUrl(ep.qrToken);
              const svg = qrSvg(url, {
                dark: '#000000',
                light: '#ffffff',
                size: 512,
                title: `QR code for ${name}`,
              });
              return (
                <li key={ep.projectId} className={styles.project}>
                  <QrCode value={url} title={`QR code for ${name}`} />
                  <div className={styles.projectText}>
                    <p className={styles.projectName}>{name}</p>
                    {p && <p className="caption">{p.teamName}</p>}
                    <p className={styles.url}>
                      <span className="sr-only">Preview link: </span>
                      <code>{url}</code>
                    </p>
                    <div className={styles.projectActions}>
                      <Button
                        onClick={() => void copy(url)}
                        aria-label={`Copy preview link for ${name}`}
                      >
                        Copy link
                      </Button>
                      <a
                        className={buttonStyles('secondary')}
                        href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                        download={`qr-${ep.qrToken}.svg`}
                        aria-label={`Download QR code for ${name}`}
                      >
                        Download SVG
                      </a>
                      {event.type === 'defense' && (
                        <Checkbox
                          label={
                            <>
                              Attended <span className="sr-only">{name}</span>
                            </>
                          }
                          checked={ep.attended}
                          disabled={attend.isPending}
                          onChange={(e) =>
                            attend.mutate({ projectId: ep.projectId, attended: e.target.checked })
                          }
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className={styles.add}>
          {eligible.length > 0 ? (
            <>
              <Select
                label="Add a project"
                value={toAdd}
                onChange={(e) => setToAdd(e.target.value)}
                className={styles.addSelect}
              >
                <option value="">Choose a project</option>
                {eligible.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.teamName}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                disabled={!toAdd}
                loading={add.isPending}
                onClick={() => add.mutate(toAdd)}
              >
                Add project
              </Button>
            </>
          ) : (
            <p className="caption">
              {event.type === 'defense'
                ? 'No other project is waiting for a defense.'
                : 'No other published project can be added.'}
            </p>
          )}
        </div>
      </section>
    </Card>
  );
}
