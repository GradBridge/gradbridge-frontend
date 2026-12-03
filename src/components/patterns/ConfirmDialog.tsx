import { useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Modal } from '@/components/ui';
import { isAppError } from '@/types';

/** Buttons that say nothing about what will happen are not allowed in a confirm dialog (rule 10). */
const GENERIC = new Set([
  'ok',
  'okay',
  'yes',
  'no',
  'confirm',
  'continue',
  'submit',
  'done',
  'accept',
  'proceed',
  'sure',
]);

export function isGenericLabel(label: string): boolean {
  return GENERIC.has(label.trim().toLowerCase().replace(/[.!]/g, ''));
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  /** Runs when the person confirms. The dialog closes when it resolves; it stays open if it throws. */
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: ReactNode;
  /** A specific verb phrase: "Withdraw project", "Remove member", "Decline request". Never "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** Destructive actions use the red button and start with focus on Cancel. Default true. */
  destructive?: boolean;
  /** Extra content, e.g. a reason textarea. */
  children?: ReactNode;
  /** Disables the confirm button until the extra content is valid. */
  confirmDisabled?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = true,
  children,
  confirmDisabled,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  if (isGenericLabel(confirmLabel)) {
    const msg = `ConfirmDialog: "${confirmLabel}" is not a specific action. Use a verb phrase such as "Withdraw project".`;
    if (import.meta.env.PROD) console.warn(msg);
    else throw new Error(msg);
  }
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      // stay open and say what happened; nothing was changed
      setError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={
        busy
          ? () => {}
          : () => {
              setError(null);
              onClose();
            }
      }
      title={title}
      description={description}
      initialFocusRef={destructive ? cancel : undefined}
      footer={
        <>
          <Button ref={cancel} onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => void run()}
            loading={busy}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {error && (
        <Alert tone="error" title="Could not finish">
          {error}
        </Alert>
      )}
    </Modal>
  );
}
