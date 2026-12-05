import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { Alert, Button, Input, Select, Switch } from '@/components/ui';
import type { EvidenceLink } from '@/types';
import { FileUploader } from './FileUploader';
import type { Values } from './schema';
import styles from '../UploadWizard.module.css';

const KIND: Record<EvidenceLink['kind'], string> = {
  github: 'Source code',
  report: 'Report',
  slides: 'Slides',
};

export const visibilityText = (allowed: boolean) =>
  allowed
    ? 'Public: the name and link are shown to everyone who can see your project.'
    : 'Private: only your supervisor and the college can open this link.';

export function StepFiles() {
  const { watch, setValue } = useFormContext<Values>();
  const links = watch('evidence');
  const [kind, setKind] = useState<EvidenceLink['kind']>('github');
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [errs, setErrs] = useState<{ label?: string; url?: string }>({});

  const set = (next: EvidenceLink[]) => setValue('evidence', next, { shouldDirty: true });
  const add = () => {
    const e: typeof errs = {};
    if (!label.trim()) e.label = 'Give the link a short name.';
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim()))
      e.url = 'Enter a full web address starting with https://';
    setErrs(e);
    if (e.label || e.url) return;
    set([
      ...links,
      { id: `ev-${Date.now()}`, kind, label: label.trim(), url: url.trim(), allowed },
    ]);
    setLabel('');
    setUrl('');
    setAllowed(false);
  };

  return (
    <div className={styles.stack}>
      <Alert tone="info" title="This step is optional">
        You can skip it and publish without links or files. Anything marked Public is shown on your
        project page.
      </Alert>

      <section aria-labelledby="links-h" className={styles.stack}>
        <h2 id="links-h" className={styles.h2}>
          Links
        </h2>
        {links.length > 0 && (
          <ul className={styles.files} aria-label="Added links">
            {links.map((l) => (
              <li key={l.id} className={styles.file}>
                <div className={styles.fileHead}>
                  <span className={styles.fileName}>
                    {KIND[l.kind]}: {l.label} <span className="caption">{l.url}</span>
                  </span>
                </div>
                <Switch
                  label={`Show “${l.label}” publicly`}
                  description={visibilityText(l.allowed)}
                  checked={l.allowed}
                  onChange={(v) =>
                    set(links.map((x) => (x.id === l.id ? { ...x, allowed: v } : x)))
                  }
                />
                <div className={styles.fileActions}>
                  <Button
                    variant="tertiary"
                    onClick={() => set(links.filter((x) => x.id !== l.id))}
                  >
                    Remove {l.label}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.addLink}>
          <Select
            label="Type"
            value={kind}
            onChange={(e) => setKind(e.target.value as EvidenceLink['kind'])}
          >
            <option value="github">Source code</option>
            <option value="report">Report</option>
            <option value="slides">Slides</option>
          </Select>
          <Input
            label="Name"
            value={label}
            error={errs.label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Input
            label="Web address"
            type="url"
            inputMode="url"
            placeholder="https://"
            value={url}
            error={errs.url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Switch
            label="Show this link publicly"
            description={visibilityText(allowed)}
            checked={allowed}
            onChange={setAllowed}
          />
          <div>
            <Button
              variant="secondary"
              leftIcon={<Plus size={18} aria-hidden="true" />}
              onClick={add}
            >
              Add link
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="files-h" className={styles.stack}>
        <h2 id="files-h" className={styles.h2}>
          Files
        </h2>
        <FileUploader />
      </section>
    </div>
  );
}
