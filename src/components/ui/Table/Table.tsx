import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Table.module.css';

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Plain-text header used as the label in the stacked mobile layout. */
  mobileLabel?: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;
  /** Renders this cell as <th scope="row"> (the row's name). */
  rowHeader?: boolean;
  align?: 'start' | 'end';
}

export interface SortState {
  key: string;
  direction: 'asc' | 'desc';
}

export interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Accessible table name. Visible if `showCaption`. */
  caption: string;
  showCaption?: boolean;
  sort?: SortState | null;
  onSortChange?: (sort: SortState) => void;
  /** Row actions slot, typically a Dropdown. */
  rowActions?: (row: T) => ReactNode;
  actionsHeader?: string;
  /** Shown when `rows` is empty. */
  empty?: ReactNode;
  className?: string;
}

/** Real <table>; at <= 600px every row becomes a stacked card (labels come from data-label). */
export function Table<T>({
  columns,
  rows,
  rowKey,
  caption,
  showCaption,
  sort,
  onSortChange,
  rowActions,
  actionsHeader = 'Actions',
  empty,
  className,
}: TableProps<T>) {
  if (rows.length === 0 && empty) return <div className={styles.empty}>{empty}</div>;
  return (
    <div className={cn(styles.wrap, className)}>
      <table className={styles.table}>
        <caption className={showCaption ? styles.caption : 'sr-only'}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const ariaSort = active
                ? sort!.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : c.sortable
                  ? 'none'
                  : undefined;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={ariaSort}
                  className={styles[c.align ?? 'start']}
                >
                  {c.sortable && onSortChange ? (
                    <button
                      type="button"
                      className={styles.sortBtn}
                      onClick={() =>
                        onSortChange({
                          key: c.key,
                          direction: active && sort!.direction === 'asc' ? 'desc' : 'asc',
                        })
                      }
                    >
                      {c.header}
                      {active ? (
                        sort!.direction === 'asc' ? (
                          <ArrowUp size={14} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={14} aria-hidden="true" />
                        )
                      ) : (
                        <ChevronsUpDown size={14} aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
            {rowActions && (
              <th scope="col" className={styles.end}>
                <span className="sr-only">{actionsHeader}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => {
                const label = c.mobileLabel ?? (typeof c.header === 'string' ? c.header : '');
                return c.rowHeader ? (
                  <th key={c.key} scope="row" data-label={label} className={styles.rowHeader}>
                    {c.render(row)}
                  </th>
                ) : (
                  <td key={c.key} data-label={label} className={styles[c.align ?? 'start']}>
                    {c.render(row)}
                  </td>
                );
              })}
              {rowActions && <td className={cn(styles.end, styles.actions)}>{rowActions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
