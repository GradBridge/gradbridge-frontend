import { useQuery } from '@tanstack/react-query';
import { BarChart2 } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { StatsSummary } from '@/types';
import { BarChart, type BarRow } from './BarChart';
import styles from './Reports.module.css';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function departmentSummary(rows: StatsSummary['projectsByDepartment']): string {
  const total = rows.reduce((s, r) => s + r.count, 0);
  if (total === 0) return 'No projects have been created yet.';
  const top = Math.max(...rows.map((r) => r.count));
  const leaders = rows.filter((r) => r.count === top).map((r) => r.department);
  return `${plural(total, 'project')} in total across ${plural(rows.length, 'department')}. Most: ${leaders.join(' and ')} with ${top}.`;
}

function technologySummary(rows: StatsSummary['topTechnologies']): string {
  if (rows.length === 0) return 'No project is published yet, so there is no technology data.';
  const [first, ...rest] = rows;
  return `${first.name} is used most, in ${plural(first.count, 'published project')}.${rest.length ? ` ${plural(rest.length, 'other technology', 'other technologies')} follow.` : ''}`;
}

function eventSummary(rows: StatsSummary['eventResults']): string {
  if (rows.length === 0) return 'There are no events yet.';
  const attended = rows.reduce((s, r) => s + r.attended, 0);
  const interested = rows.reduce((s, r) => s + r.interested, 0);
  return `${plural(rows.length, 'event')}: ${plural(attended, 'project')} attended and ${plural(interested, 'contact request')} from companies in total.`;
}

export default function Reports() {
  const stats = useQuery({ queryKey: qk.stats, queryFn: () => adminApi.getStats() });

  return (
    <div className="page">
      <PageHeader
        title="Reports"
        description="Projects, technologies and event results. The numbers come from the same data as the dashboard and cover every academic year."
      />
      <QueryState query={stats} loading="page" errorTitle="Could not load the reports">
        {(s) => {
          const departments: BarRow[] = s.projectsByDepartment.map((d) => ({
            label: d.department,
            bars: [{ value: d.count }],
          }));
          const technologies: BarRow[] = s.topTechnologies.map((t) => ({
            label: t.name,
            bars: [{ value: t.count }],
          }));
          const events: BarRow[] = s.eventResults.map((e) => ({
            label: e.event,
            bars: [
              { name: 'Attended', value: e.attended },
              { name: 'Interested', value: e.interested },
            ],
          }));
          const none = (title: string, text: string) => (
            <EmptyState
              icon={<BarChart2 size={28} />}
              title={title}
              description={text}
              headingLevel={2}
            />
          );
          return (
            <div className={styles.charts}>
              {departments.length > 0 ? (
                <BarChart
                  id="dept"
                  title="Projects per department"
                  description="Every project, whatever its stage."
                  labelHeader="Department"
                  valueHeader="Projects"
                  rows={departments}
                  summary={departmentSummary(s.projectsByDepartment)}
                />
              ) : (
                none('No departments', 'Departments appear here once projects exist.')
              )}
              {technologies.length > 0 ? (
                <BarChart
                  id="tech"
                  title="Most-used technologies"
                  description="Counted in published projects."
                  labelHeader="Technology"
                  valueHeader="Published projects"
                  rows={technologies}
                  summary={technologySummary(s.topTechnologies)}
                />
              ) : (
                none(
                  'No technology data yet',
                  'Technologies appear here once projects are published.',
                )
              )}
              {events.length > 0 ? (
                <BarChart
                  id="events"
                  title="Event results"
                  description="Projects that attended, and contact requests from companies for those projects."
                  labelHeader="Event"
                  valueHeader="Count"
                  rows={events}
                  summary={eventSummary(s.eventResults)}
                />
              ) : (
                none('No events yet', 'Results appear here after the first event.')
              )}
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
