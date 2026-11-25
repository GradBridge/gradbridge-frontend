import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './SegmentedControl.module.css';

export interface SegmentOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  options: SegmentOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible name of the group. */
  label: string;
  className?: string;
}

/** Native radio inputs, so arrow-key navigation and semantics come for free. */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onChange,
  label,
  className,
}: SegmentedControlProps) {
  const name = useId();
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value);
  const current = value ?? inner;
  return (
    <div role="radiogroup" aria-label={label} className={cn(styles.group, className)}>
      {options.map((o) => (
        <label key={o.value} className={cn(styles.item, o.value === current && styles.selected)}>
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={o.value === current}
            disabled={o.disabled}
            className="sr-only"
            onChange={() => {
              if (value === undefined) setInner(o.value);
              onChange?.(o.value);
            }}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}
