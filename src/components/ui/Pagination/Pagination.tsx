import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Pagination.module.css';

export interface PaginationProps {
  page: number; // 1-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
  className?: string;
}

function pageList(page: number, pages: number): Array<number | 'gap'> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  label = 'Pagination',
  className,
}: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label={label} className={cn(styles.nav, className)}>
      <p className={styles.summary} aria-live="polite">
        Showing {from}–{to} of {total}
      </p>
      {pages > 1 && (
        <ul className={styles.list}>
          <li>
            <button
              type="button"
              className={styles.btn}
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
              <span>Previous</span>
            </button>
          </li>
          {pageList(page, pages).map((p, i) =>
            p === 'gap' ? (
              <li key={`g${i}`} aria-hidden="true" className={styles.gap}>
                …
              </li>
            ) : (
              <li key={p} className="hide-mobile">
                <button
                  type="button"
                  className={cn(styles.btn, styles.num, p === page && styles.current)}
                  aria-current={p === page ? 'page' : undefined}
                  aria-label={`Page ${p}`}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              className={styles.btn}
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
            >
              <span>Next</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        </ul>
      )}
    </nav>
  );
}
