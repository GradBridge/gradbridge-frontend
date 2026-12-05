import { useMemo } from 'react';
import { qrMatrix, qrPath } from './qr';
import styles from './Events.module.css';

export interface QrCodeProps {
  value: string;
  /** Accessible name, e.g. "QR code for CareConnect AI". */
  title: string;
}

/** The QR code as an inline SVG. Dark on a light tile in every theme, so scanners can read it. */
export function QrCode({ value, title }: QrCodeProps) {
  const { d, size } = useMemo(() => qrPath(qrMatrix(value).modules), [value]);
  return (
    <svg
      className={styles.qr}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={title}
      shapeRendering="crispEdges"
    >
      <title>{title}</title>
      <path d={d} />
    </svg>
  );
}
