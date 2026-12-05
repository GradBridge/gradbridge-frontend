import { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button, ProgressBar } from '@/components/ui';
import styles from '../UploadWizard.module.css';

const MB = 1024 * 1024;
export const LIMITS = [
  {
    label: 'Images',
    formats: 'PNG, JPG or WebP',
    max: 5 * MB,
    ext: ['png', 'jpg', 'jpeg', 'webp'],
  },
  { label: 'Report', formats: 'PDF', max: 20 * MB, ext: ['pdf'] },
  { label: 'Slides', formats: 'PPT or PPTX', max: 25 * MB, ext: ['ppt', 'pptx'] },
];
const MAX_FILES = 10;
const ACCEPT = LIMITS.flatMap((l) => l.ext.map((e) => `.${e}`)).join(',');

interface Item {
  id: number;
  name: string;
  size: number;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
  retryable?: boolean;
}

const size = (n: number) =>
  n >= MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

function check(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const rule = LIMITS.find((l) => l.ext.includes(ext));
  if (!rule) return 'This format is not accepted. Use PNG, JPG, WebP, PDF, PPT or PPTX.';
  if (file.size > rule.max) return `Too large. ${rule.label} files can be up to ${size(rule.max)}.`;
  return null;
}

const failMode = () => new URLSearchParams(window.location.search).get('fail') === '1';

/**
 * Preview uploader: files are checked and shown with progress, but not stored yet (real storage is
 * out of scope). `uploadStep` can be replaced in tests.
 */
export function FileUploader({ step = 25, tickMs = 120 }: { step?: number; tickMs?: number }) {
  const [items, setItems] = useState<Item[]>([]);
  const [announce, setAnnounce] = useState('');
  const next = useRef(1);
  const timers = useRef(new Map<number, number>());
  const attempts = useRef(new Map<number, number>());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((h) => window.clearInterval(h));
  }, []);

  const patch = (id: number, p: Partial<Item>) =>
    setItems((l) => l.map((i) => (i.id === id ? { ...i, ...p } : i)));

  const run = (id: number, name: string) => {
    attempts.current.set(id, (attempts.current.get(id) ?? 0) + 1);
    patch(id, { status: 'uploading', progress: 0, error: undefined });
    const h = window.setInterval(() => {
      setItems((l) =>
        l.map((i) => {
          if (i.id !== id || i.status !== 'uploading') return i;
          const progress = Math.min(100, i.progress + step);
          if (failMode() && attempts.current.get(id) === 1 && progress >= 50) {
            window.clearInterval(h);
            setAnnounce(`Upload of ${name} was interrupted.`);
            return {
              ...i,
              status: 'error',
              error: 'The upload was interrupted. Nothing was lost.',
              retryable: true,
            };
          }
          if (progress >= 100) {
            window.clearInterval(h);
            setAnnounce(`${name} uploaded.`);
            return { ...i, progress: 100, status: 'done' };
          }
          return { ...i, progress };
        }),
      );
    }, tickMs);
    timers.current.set(id, h);
  };

  const add = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_FILES - items.length;
    Array.from(files)
      .slice(0, Math.max(room, 0))
      .forEach((f) => {
        const id = next.current++;
        const err = check(f);
        const base: Item = { id, name: f.name, size: f.size, progress: 0, status: 'uploading' };
        if (err) {
          setItems((l) => [...l, { ...base, status: 'error', error: err }]);
          setAnnounce(`${f.name} was not accepted.`);
        } else {
          setItems((l) => [...l, base]);
          run(id, f.name);
        }
      });
  };

  const remove = (id: number) => {
    const h = timers.current.get(id);
    if (h) window.clearInterval(h);
    setItems((l) => l.filter((i) => i.id !== id));
  };

  return (
    <div className={styles.stack}>
      <ul className={styles.limits} aria-label="Accepted files and limits">
        {LIMITS.map((l) => (
          <li key={l.label}>
            <strong>{l.label}:</strong> {l.formats}, up to {size(l.max)} each
          </li>
        ))}
        <li>Up to {MAX_FILES} files in total.</li>
      </ul>
      <div>
        <label className={styles.fileButton}>
          <span>Choose files</span>
          <input
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <p className="caption">
        Files are checked here as a preview. They are not stored yet, so they are not part of your
        submission.
      </p>
      <div role="status" className="sr-only">
        {announce}
      </div>
      {items.length > 0 && (
        <ul className={styles.files} aria-label="Selected files">
          {items.map((i) => (
            <li key={i.id} className={styles.file}>
              <div className={styles.fileHead}>
                <span className={styles.fileName}>
                  {i.name} <span className="caption">({size(i.size)})</span>
                </span>
                <span className={styles.fileStatus}>
                  {i.status === 'done' ? 'Uploaded' : i.status === 'error' ? 'Failed' : 'Uploading'}
                </span>
              </div>
              {i.status === 'uploading' && (
                <ProgressBar value={i.progress} label={`Uploading ${i.name}`} />
              )}
              {i.status === 'error' && (
                <p className={styles.fileError} role="alert">
                  {i.error}
                </p>
              )}
              <div className={styles.fileActions}>
                {i.status === 'error' && i.retryable && (
                  <Button
                    variant="secondary"
                    leftIcon={<RefreshCw size={16} aria-hidden="true" />}
                    onClick={() => run(i.id, i.name)}
                  >
                    Retry upload of {i.name}
                  </Button>
                )}
                <Button
                  variant="tertiary"
                  leftIcon={<X size={16} aria-hidden="true" />}
                  onClick={() => remove(i.id)}
                >
                  Remove {i.name}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
