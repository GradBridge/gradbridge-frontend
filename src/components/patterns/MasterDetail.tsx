import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import styles from './MasterDetail.module.css';

export interface DataListItem {
  id: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Right-aligned: a StatusBadge, a count. */
  meta?: ReactNode;
}

export interface DataListProps {
  items: DataListItem[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  /** Accessible name of the list. */
  label: string;
  className?: string;
}

/** Selectable list; each row is a real button, the selected one has aria-current. */
export function DataList({ items, selectedId, onSelect, label, className }: DataListProps) {
  return (
    <ul aria-label={label} className={cn(styles.list, className)}>
      {items.map((it) => (
        <li key={it.id}>
          <button
            type="button"
            className={cn(styles.row, it.id === selectedId && styles.selected)}
            aria-current={it.id === selectedId ? 'true' : undefined}
            onClick={() => onSelect(it.id)}
          >
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>{it.title}</span>
              {it.subtitle && <span className={styles.rowSub}>{it.subtitle}</span>}
            </span>
            {it.meta && <span className={styles.rowMeta}>{it.meta}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface MasterDetailProps {
  list: ReactNode;
  detail: ReactNode;
  /** True when something is selected (drives the single-column mobile/tablet view). */
  hasSelection: boolean;
  onBack: () => void;
  backLabel?: string;
  /** Shown in the detail column when nothing is selected (desktop). */
  placeholder?: ReactNode;
  className?: string;
}

/** List on the left, detail on the right (≥ 1024px). Below that only one is shown, with a Back button. */
export function MasterDetail({
  list,
  detail,
  hasSelection,
  onBack,
  backLabel = 'Back to list',
  placeholder,
  className,
}: MasterDetailProps) {
  const wide = useMediaQuery('(min-width: 1024px)');
  if (!wide) {
    return (
      <div className={className}>
        {hasSelection ? (
          <div className={styles.stack}>
            <div>
              <Button
                variant="tertiary"
                leftIcon={<ArrowLeft size={18} aria-hidden="true" />}
                onClick={onBack}
              >
                {backLabel}
              </Button>
            </div>
            {detail}
          </div>
        ) : (
          list
        )}
      </div>
    );
  }
  return (
    <div className={cn(styles.grid, className)}>
      <div className={styles.master}>{list}</div>
      <div className={styles.detail}>
        {hasSelection
          ? detail
          : (placeholder ?? <p className="caption">Select an item to see its details.</p>)}
      </div>
    </div>
  );
}
