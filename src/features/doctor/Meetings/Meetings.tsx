import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarClock, Users } from 'lucide-react';
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Input,
  Select,
  Sheet,
  Table,
  type Column,
} from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { doctorApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Meeting, type TeamSummary } from '@/types';
import { DAY_NAMES } from '@/utils/meetings';
import styles from './Meetings.module.css';

const schema = z.object({
  teamId: z.string().min(1, 'Choose a team.'),
  day: z.string().min(1, 'Choose a day.'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Enter a time like 11:00.'),
  location: z.string().trim().min(1, 'Enter a location or meeting link.'),
  repeatWeekly: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

interface Row {
  teamId: string;
  teamName: string;
  projectName: string;
  meeting?: Meeting;
}

function MeetingSheet({
  open,
  onClose,
  teams,
  initialTeamId,
  meetings,
}: {
  open: boolean;
  onClose: () => void;
  teams: TeamSummary[];
  initialTeamId?: string;
  meetings: Meeting[];
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const existing = meetings.find((m) => m.teamId === initialTeamId);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      teamId: initialTeamId ?? '',
      day: existing ? String(existing.day) : '0',
      time: existing?.time ?? '11:00',
      location: existing?.location ?? '',
      repeatWeekly: existing?.repeatWeekly ?? true,
    },
  });
  const save = useMutation({
    mutationFn: (v: FormValues) =>
      doctorApi.saveMeeting(v.teamId, {
        day: Number(v.day),
        time: v.time,
        location: v.location.trim(),
        repeatWeekly: v.repeatWeekly,
        // a reminder is only scheduled when day and time are set (the form requires both)
        reminder: 'scheduled',
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting saved', 'The team was notified and a reminder is scheduled.');
      onClose();
    },
    onError: (e) => toast.error('Could not save the meeting', isAppError(e) ? e.message : 'Nothing was changed.'),
  });
  const v = watch();
  const dayName = DAY_NAMES[Number(v.day)] ?? '';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Set meeting"
      description="Choose when the team meets you each week."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="meeting-form"
            loading={save.isPending}
          >
            Save meeting
          </Button>
        </>
      }
    >
      <form id="meeting-form" className={styles.form} noValidate onSubmit={handleSubmit((d) => save.mutate(d))}>
        <Select label="Team" required error={errors.teamId?.message} {...register('teamId')}>
          <option value="">Choose a team</option>
          {teams.map((t) => (
            <option key={t.teamId} value={t.teamId}>
              {t.teamName} · {t.projectName}
            </option>
          ))}
        </Select>
        <Select label="Day" required error={errors.day?.message} {...register('day')}>
          {DAY_NAMES.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </Select>
        <Input label="Time" type="time" required error={errors.time?.message} {...register('time')} />
        <Input
          label="Location or link"
          required
          hint="For example Lab 3 or a video-call link."
          error={errors.location?.message}
          {...register('location')}
        />
        <Checkbox label="Repeat weekly" {...register('repeatWeekly')} />
        <Accordion
          items={[
            {
              id: 'preview',
              title: 'Reminder preview',
              content: (
                <p>
                  “Reminder: meeting with your supervisor on {dayName} at {v.time || '--:--'}
                  {v.location ? `, ${v.location}` : ''}.” Sent to every team member before the meeting.
                </p>
              ),
            },
          ]}
        />
      </form>
    </Sheet>
  );
}

export default function Meetings() {
  const [sheet, setSheet] = useState<{ open: boolean; teamId?: string }>({ open: false });
  const teams = useQuery({ queryKey: qk.doctor.teams, queryFn: doctorApi.listTeamSummaries });
  const meetings = useQuery({ queryKey: qk.meetings(), queryFn: () => doctorApi.listMeetings() });

  const rows: Row[] =
    teams.data?.map((t) => ({
      teamId: t.teamId,
      teamName: t.teamName,
      projectName: t.projectName,
      meeting: meetings.data?.find((m) => m.teamId === t.teamId),
    })) ?? [];

  const columns: Column<Row>[] = [
    { key: 'team', header: 'Team', mobileLabel: 'Team', rowHeader: true, render: (r) => `${r.teamName} · ${r.projectName}` },
    { key: 'day', header: 'Day', mobileLabel: 'Day', render: (r) => (r.meeting ? DAY_NAMES[r.meeting.day] : 'Not set') },
    { key: 'time', header: 'Time', mobileLabel: 'Time', render: (r) => r.meeting?.time ?? '–' },
    { key: 'where', header: 'Location or link', mobileLabel: 'Location', render: (r) => r.meeting?.location ?? '–' },
    {
      key: 'rem',
      header: 'Reminder',
      mobileLabel: 'Reminder',
      render: (r) =>
        r.meeting?.reminder === 'scheduled' ? (
          <Badge tone="success">Reminder scheduled</Badge>
        ) : (
          <Badge tone="neutral">Reminder not set</Badge>
        ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Students / Teams"
        description="Weekly meetings with the teams you supervise."
        action={
          <Button variant="primary" onClick={() => setSheet({ open: true })}>
            Set meeting
          </Button>
        }
      />
      <Alert tone="info">A reminder is only scheduled once a day and time are set.</Alert>
      <QueryState
        query={teams}
        loading="table"
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState icon={<Users size={28} />} title="No teams yet" description="Accept a supervision request to set meetings." />}
      >
        {() => (
          <QueryState query={meetings} loading="table">
            {() => (
              <Table
                caption="Weekly meetings"
                columns={columns}
                rows={rows}
                rowKey={(r) => r.teamId}
                rowActions={(r) => (
                  <Button variant="secondary" onClick={() => setSheet({ open: true, teamId: r.teamId })}>
                    <CalendarClock size={16} aria-hidden="true" /> {r.meeting ? 'Edit' : 'Set'}
                    <span className="sr-only"> meeting for {r.teamName}</span>
                  </Button>
                )}
              />
            )}
          </QueryState>
        )}
      </QueryState>
      {sheet.open && (
        <MeetingSheet
          open
          onClose={() => setSheet({ open: false })}
          teams={teams.data ?? []}
          initialTeamId={sheet.teamId}
          meetings={meetings.data ?? []}
        />
      )}
    </div>
  );
}
