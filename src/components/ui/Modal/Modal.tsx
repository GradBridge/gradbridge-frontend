import { Overlay, type OverlayProps } from '../_internal/Overlay';

export type ModalProps = Omit<OverlayProps, 'variant'>;

/** Centered dialog. Footer holds the actions (one primary). */
export function Modal(props: ModalProps) {
  return <Overlay {...props} variant="modal" />;
}
