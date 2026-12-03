import { useState } from 'react';
import { Accessibility } from 'lucide-react';
import { Button, Modal, SegmentedControl, Switch } from '@/components/ui';
import { usePreferences } from '@/hooks/usePreferences';
import styles from './Topbar.module.css';

/** Text size + high contrast, available to everyone (also visitors). Applies immediately app-wide. */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const { textSize, setTextSize, highContrast, setHighContrast } = usePreferences();
  return (
    <>
      <Button
        iconOnly
        variant="tertiary"
        aria-label="Accessibility settings"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Accessibility size={22} aria-hidden="true" />
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Accessibility settings"
        description="These apply immediately and are remembered on this device."
        closeOnBackdrop
        footer={
          <Button variant="primary" onClick={() => setOpen(false)}>
            Done
          </Button>
        }
      >
        <div className={styles.a11yBody}>
          <div>
            <p className={styles.a11yLabel} id="a11y-text-label">
              Text size
            </p>
            <SegmentedControl
              label="Text size"
              value={textSize}
              onChange={(v) => setTextSize(v === 'large' ? 'large' : 'normal')}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'large', label: 'Larger' },
              ]}
            />
          </div>
          <Switch
            label="High contrast"
            description="Darker text and stronger borders."
            checked={highContrast}
            onChange={setHighContrast}
          />
        </div>
      </Modal>
    </>
  );
}
