import { cn } from '@/utils/cn';
import styles from './ProjectImage.module.css';

const PAIRS: Array<[string, string]> = [
  ['var(--brand)', 'var(--teal)'],
  ['var(--info)', 'var(--brand)'],
  ['var(--cta)', 'var(--brand-h)'],
  ['var(--brand-h)', 'var(--info)'],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Deterministic illustrated placeholder (no remote images). Decorative: the card title carries the meaning. */
export function ProjectImage({
  seed,
  variant = 0,
  className,
}: {
  seed: string;
  variant?: number;
  className?: string;
}) {
  const h = hash(seed) + variant * 7;
  const [a, b] = PAIRS[h % PAIRS.length];
  const id = `g${hash(seed)}${variant}`;
  const cx = 60 + (h % 120);
  const r = 28 + (h % 24);
  return (
    <svg
      className={cn(styles.img, className)}
      viewBox="0 0 240 135"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="240" height="135" fill={`url(#${id})`} />
      <circle cx={cx} cy="40" r={r} fill="var(--surface)" opacity="0.14" />
      <circle cx={240 - cx / 2} cy="105" r={r + 14} fill="var(--surface)" opacity="0.1" />
      <rect x="28" y="78" width="96" height="10" rx="5" fill="var(--surface)" opacity="0.5" />
      <rect x="28" y="96" width="64" height="10" rx="5" fill="var(--surface)" opacity="0.35" />
      <path d="M150 112 L178 70 L206 112 Z" fill="var(--surface)" opacity="0.55" />
    </svg>
  );
}
