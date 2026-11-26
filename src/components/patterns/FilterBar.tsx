import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { S } from '@/utils/strings';
import styles from './FilterBar.module.css';

export interface FilterChip {
  id: string;
  /** Text of the active filter, e.g. "Field: AI". */
  label: string;
  onRemove: () => void;
}

export interface FilterBarProps {
  search?: { value: string; onChange: (v: string) => void; label: string; placeholder?: string };
  /** Filter controls (SegmentedControl, Select …). */
  children?: ReactNode;
  chips?: FilterChip[];
  onReset?: () => void;
  /** "12 projects" etc. Announced politely when it changes. */
  resultCount?: ReactNode;
  className?: string;
}

/** Search + filters + removable active-filter chips + live result count. */
export function FilterBar({
  search,
  children,
  chips = [],
  onReset,
  resultCount,
  className,
}: FilterBarProps) {
  return (
    <div className={className}>
      <div role="search" aria-label="Filters" className={styles.bar}>
        {search && (
          <div className={styles.search}>
            <Input
              type="search"
              label={search.label}
              hideLabel
              prefixIcon={<Search size={18} />}
              placeholder={search.placeholder}
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              autoComplete="off"
            />
          </div>
        )}
        {children && <div className={styles.controls}>{children}</div>}
      </div>
      <div className={styles.status}>
        {resultCount !== undefined && (
          <p className={styles.count} aria-live="polite">
            {resultCount}
          </p>
        )}
        {chips.length > 0 && (
          <ul className={styles.chips} aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={styles.chip}
                  onClick={c.onRemove}
                  aria-label={`Remove filter: ${c.label}`}
                >
                  <span>{c.label}</span>
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
            {onReset && (
              <li>
                <Button variant="tertiary" onClick={onReset}>
                  {S.resetFilters}
                </Button>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
