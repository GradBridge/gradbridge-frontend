import { Accordion } from '@/components/ui';
import type { WeeklyReport } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../WeeklyReports.module.css';

/** Read-only list. The first (latest) report starts open. */
export function PreviousReports({ reports }: { reports: WeeklyReport[] }) {
  return (
    <Accordion
      type="multiple"
      headingLevel={3}
      defaultOpen={reports[0] ? [reports[0].id] : []}
      items={reports.map((r) => ({
        id: r.id,
        title: (
          <span className={styles.rTitle}>
            Week of {formatDate(r.weekOf)}
            <span className="caption">
              {' '}
              · sent {formatDate(r.sentAt)} ·{' '}
              {r.readByDoctor ? 'Read by supervisor' : 'Not read yet'}
            </span>
          </span>
        ),
        content: (
          <div className={styles.report}>
            <h4>Completed this week</h4>
            <ul>
              {r.completed.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <h4>Next week</h4>
            <p>{r.next}</p>
            <h4>Blockers</h4>
            <p>{r.blockers}</p>
          </div>
        ),
      }))}
    />
  );
}
