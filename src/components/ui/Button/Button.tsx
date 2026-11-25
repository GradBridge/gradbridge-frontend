import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger';
export type ButtonSize = 'md' | 'lg';

interface Common {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}
type NativeProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>;

export type ButtonProps =
  | (Common & NativeProps & { iconOnly?: false; children: ReactNode })
  | (Common &
      NativeProps & {
        iconOnly: true;
        /** Icon-only buttons need an accessible name. */
        'aria-label': string;
        children: ReactNode;
      });

/** Class names so that router `<Link>`s can look like buttons (navigation stays a real link). */
export function buttonStyles(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  opts: { fullWidth?: boolean; iconOnly?: boolean } = {},
): string {
  return cn(
    styles.button,
    styles[variant],
    size === 'lg' && styles.lg,
    opts.fullWidth && styles.full,
    opts.iconOnly && styles.iconOnly,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
  const {
    variant = 'secondary',
    size = 'md',
    loading = false,
    fullWidth,
    leftIcon,
    rightIcon,
    iconOnly,
    children,
    className,
    disabled,
    type = 'button',
    ...rest
  } = props as Common &
    NativeProps & { iconOnly?: boolean; children: ReactNode; className?: string };
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonStyles(variant, size, { fullWidth, iconOnly }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className={styles.spinner} aria-hidden="true" size={18} /> : leftIcon}
      {iconOnly ? children : <span>{children}</span>}
      {!loading && rightIcon}
      {loading && !iconOnly && <span className="sr-only">Loading</span>}
    </button>
  );
});
