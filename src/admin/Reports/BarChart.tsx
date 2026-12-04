import { Table, type Column } from '@/components/ui';
import styles from './Reports.module.css';

export interface Bar {
  /** Series name, such as "Attended". Leave out when the chart has one series. */
  name?: string;
  value: number;
}
export interface BarRow {
  label: string;
  bars: Bar[];
}

export interface BarChartProps {
  id: string;
  title: string;
  /** What the numbers mean, one sentence. */
  description: string;
  /** Column header for the label column of the table alternative. */
  labelHeader: string;
  /** Header of the value column when there is only one series. */
  valueHeader: string;
  rows: BarRow[];
  /** A sentence that says what the chart shows, for people who do not see it. */
  summary: string;
}

/**
 * Hand-built horizontal bars. The value is written next to every bar, the same numbers are also in a table
 * ("View as table"), and `summary` gives the finding in words.
 */
export function BarChart({
  id,
  title,
  description,
  labelHeader,
  valueHeader,
  rows,
  summary,
}: BarChartProps) {
  const max = Math.max(1, ...rows.flatMap((r) => r.bars.map((b) => b.value)));
  const series =
    rows[0]?.bars.map((b, i) => b.name ?? (i === 0 ? valueHeader : `Series ${i + 1}`)) ?? [];
  const columns: Column<BarRow>[] = [
    { key: 'label', header: labelHeader, rowHeader: true, render: (r) => r.label },
    ...series.map((name, i) => ({
      key: `s${i}`,
      header: name,
      align: 'end' as const,
      render: (r: BarRow) => r.bars[i]?.value ?? 0,
    })),
  ];

  return (
    <figure className={styles.chart} aria-labelledby={`${id}-t`} aria-describedby={`${id}-s`}>
      <figcaption>
        <h2 id={`${id}-t`} className={styles.h2}>
          {title}
        </h2>
        <p className="caption">{description}</p>
      </figcaption>

      <ul className={styles.bars} aria-label={`${title}: values`}>
        {rows.map((r) => (
          <li key={r.label} className={styles.barRow}>
            <span className={styles.barLabel}>{r.label}</span>
            <div className={styles.barSeries}>
              {r.bars.map((b, i) => (
                <div key={b.name ?? i} className={styles.barLine}>
                  <div className={styles.track} aria-hidden="true">
                    <div
                      className={`${styles.fill} ${i % 2 === 1 ? styles.second : ''}`}
                      style={{ inlineSize: `${(b.value / max) * 100}%` }}
                    />
                  </div>
                  <span className={styles.value}>
                    {b.name ? `${b.name}: ` : ''}
                    <strong>{b.value}</strong>
                  </span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <p id={`${id}-s`} className={styles.summary}>
        {summary}
      </p>

      <details className={styles.alt}>
        <summary>View as table</summary>
        <Table caption={title} columns={columns} rows={rows} rowKey={(r) => r.label} />
      </details>
    </figure>
  );
}
