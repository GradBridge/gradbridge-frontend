import { Overlay, type OverlayProps } from '../_internal/Overlay';

export type SheetProps = Omit<OverlayProps, 'variant'>;

/** Right-side panel on desktop; bottom sheet at <= 600px. Same a11y as Modal. */
export function Sheet(props: SheetProps) {
  return <Overlay {...props} variant="sheet" />;
}
