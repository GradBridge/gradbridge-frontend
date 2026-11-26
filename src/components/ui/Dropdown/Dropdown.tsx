import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Dropdown.module.css';

export interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export interface DropdownProps {
  items: DropdownItem[];
  /** Accessible name of the trigger, e.g. "Actions for Nour Hassan". */
  label: string;
  /** Custom trigger content; default is the "…" icon. */
  trigger?: ReactNode;
  className?: string;
}

/** The "…" row-action menu. Enter/Space/ArrowDown opens; arrows move; Esc closes and returns focus. */
export function Dropdown({ items, label, trigger, className }: DropdownProps) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number }>({ right: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  }, []);

  const openMenu = () => {
    const r = btnRef.current!.getBoundingClientRect();
    const right = Math.max(8, window.innerWidth - r.right);
    const spaceBelow = window.innerHeight - r.bottom;
    const needed = items.length * 44 + 16;
    setPos(
      spaceBelow < needed && r.top > spaceBelow
        ? { bottom: window.innerHeight - r.top + 4, right }
        : { top: r.bottom + 4, right },
    );
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const els = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])');
    els?.[0]?.focus();
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const onMenuKey = (e: KeyboardEvent) => {
    const els = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') els[(i + 1) % els.length]?.focus();
    else if (e.key === 'ArrowUp') els[(i - 1 + els.length) % els.length]?.focus();
    else if (e.key === 'Home') els[0]?.focus();
    else if (e.key === 'End') els[els.length - 1]?.focus();
    else if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    } else if (e.key === 'Tab') {
      close(false);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={cn(styles.trigger, className)}
        aria-label={trigger ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${uid}-m` : undefined}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        {trigger ?? <MoreHorizontal size={20} aria-hidden="true" />}
        {trigger && <span className="sr-only">{label}</span>}
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={`${uid}-m`}
            role="menu"
            tabIndex={-1}
            aria-label={label}
            className={styles.menu}
            style={{ top: pos.top, bottom: pos.bottom, insetInlineEnd: pos.right }}
            onKeyDown={onMenuKey}
          >
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                role="menuitem"
                disabled={it.disabled}
                className={cn(styles.item, it.danger && styles.danger)}
                onClick={() => {
                  close();
                  it.onSelect();
                }}
              >
                {it.icon}
                <span>{it.label}</span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
