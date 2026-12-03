import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Accordion.module.css';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  /** "single" keeps one panel open; "multiple" lets several stay open. */
  type?: 'single' | 'multiple';
  defaultOpen?: string[];
  /** Heading level of each item title (default 3). */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export function Accordion({
  items,
  type = 'single',
  defaultOpen = [],
  headingLevel = 3,
  className,
}: AccordionProps) {
  const uid = useId();
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const H = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const toggle = (id: string) =>
    setOpen((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : type === 'single' ? [id] : [...cur, id],
    );
  return (
    <div className={cn(styles.root, className)}>
      {items.map((it) => {
        const expanded = open.includes(it.id);
        return (
          <div key={it.id} className={styles.item}>
            <H className={styles.heading}>
              <button
                type="button"
                id={`${uid}-h-${it.id}`}
                className={styles.trigger}
                aria-expanded={expanded}
                aria-controls={`${uid}-p-${it.id}`}
                onClick={() => toggle(it.id)}
              >
                <span>{it.title}</span>
                <ChevronDown
                  size={20}
                  aria-hidden="true"
                  className={cn(styles.chev, expanded && styles.rot)}
                />
              </button>
            </H>
            <div
              id={`${uid}-p-${it.id}`}
              role="region"
              aria-labelledby={`${uid}-h-${it.id}`}
              hidden={!expanded}
              className={styles.panel}
            >
              {it.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
