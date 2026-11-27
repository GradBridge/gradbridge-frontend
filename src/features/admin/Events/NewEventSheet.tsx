import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Alert, Button, Checkbox, Input, Radio, RadioGroup, Sheet, Switch } from '@/components/ui';
import { StatusBadge } from '@/components/patterns';
import { useToast } from '@/hooks/useToast';
import { eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type AdminProjectRow, type AppEvent, type EventType } from '@/types';
import { eligibleProjects } from './EventDetail';
import styles from './Events.module.css';

export interface NewEventSheetProps {
  open: boolean;
  onClose: () => void;
  projects: AdminProjectRow[];
  /** Called with the new event so the page can open it. */
  onCreated: (event: AppEvent) => void;
}

export function NewEventSheet({ open, onClose, projects, onCreated }: NewEventSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="New event"
      description="A defense session or a job fair. You can add more projects after it is created."
    >
      {open && <Form projects={projects} onClose={onClose} onCreated={onCreated} />}
    </Sheet>
  );
}

type Errors = Partial<Record<'title' | 'date' | 'location' | 'slots', string>>;

function Form({ projects, onClose, onCreated }: Omit<NewEventSheetProps, 'open'>) {
  const toast = useToast();
  const client = useQueryClient();
  const [type, setType] = useState<EventType>('defense');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [open, setOpen] = useState(false);
  const [slots, setSlots] = useState<string[]>([]);
  const [slotDraft, setSlotDraft] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const stub = {
    id: '',
    type,
    title: '',
    date: '',
    location: '',
    openToCompanies: false,
    active: false,
    slots: [],
    projects: [],
  } as AppEvent;
  const eligible = eligibleProjects(stub, projects);

  const create = useMutation({
    mutationFn: async () => {
      const ev = await eventsApi.createEvent({
        type,
        title,
        date: new Date(`${date}T09:00:00`).toISOString(),
        location,
        openToCompanies: open,
        slotTimes: type === 'job_fair' ? slots : undefined,
      });
      // The event exists now; if a project cannot be added the person is told and can retry from the event.
      const failed: string[] = [];
      for (const id of picked) {
        try {
          await eventsApi.addProjectToEvent(ev.id, id);
        } catch {
          failed.push(projects.find((p) => p.id === id)?.name ?? 'a project');
        }
      }
      return { ev: await eventsApi.getEvent(ev.id), failed };
    },
    onSuccess: async ({ ev, failed }) => {
      await client.invalidateQueries({ queryKey: qk.events.all });
      void client.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`${ev.title} was created.`);
      if (failed.length) toast.error('Some projects were not added', failed.join(', '));
      onCreated(ev);
      onClose();
    },
    onError: (e) => {
      const field = isAppError(e) ? (e.details?.field as keyof Errors | undefined) : undefined;
      if (field && ['title', 'date', 'location'].includes(field))
        setErrors({ [field]: (e as Error).message });
      else setFormError(isAppError(e) ? e.message : 'Something went wrong. Nothing was created.');
    },
  });

  const addSlot = () => {
    if (!slotDraft) return;
    if (slots.includes(slotDraft)) {
      setErrors((c) => ({ ...c, slots: 'This time is already in the list.' }));
      return;
    }
    setSlots((c) => [...c, slotDraft].sort());
    setSlotDraft('');
    setErrors((c) => ({ ...c, slots: undefined }));
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const next: Errors = {};
    if (title.trim().length < 3) next.title = 'Give the event a title.';
    if (!date) next.date = 'Choose a date.';
    if (!location.trim()) next.location = 'Say where it takes place.';
    if (type === 'job_fair' && slots.length === 0)
      next.slots = 'Add at least one time slot so companies can book.';
    setErrors(next);
    if (Object.keys(next).length === 0) create.mutate();
  };

  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <RadioGroup legend="Type" required>
        <Radio
          name="event-type"
          value="defense"
          label="Defense session"
          description="Teams present their projects to the doctors."
          variant="card"
          checked={type === 'defense'}
          onChange={() => {
            setType('defense');
            setPicked([]);
          }}
        />
        <Radio
          name="event-type"
          value="job_fair"
          label="Job fair"
          description="Companies meet students and book time slots."
          variant="card"
          checked={type === 'job_fair'}
          onChange={() => {
            setType('job_fair');
            setPicked([]);
            setOpen(true);
          }}
        />
      </RadioGroup>
      <Input
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
        required
      />
      <Input
        label="Date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        error={errors.date}
        required
      />
      <Input
        label="Location"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        error={errors.location}
        required
      />
      <Switch
        label="Open to companies"
        description="Verified companies can see this event and book a time."
        checked={open}
        onChange={setOpen}
      />

      {type === 'job_fair' && (
        <fieldset className={styles.slots}>
          <legend>Time slots</legend>
          <div className={styles.slotAdd}>
            <Input
              label="Slot time"
              type="time"
              value={slotDraft}
              onChange={(e) => setSlotDraft(e.target.value)}
              error={errors.slots}
              hint="Add one time at a time."
            />
            <Button onClick={addSlot} leftIcon={<Plus size={18} aria-hidden="true" />}>
              Add time slot
            </Button>
          </div>
          {slots.length > 0 && (
            <ul className={styles.slotList} aria-label="Time slots added">
              {slots.map((t) => (
                <li key={t}>
                  <span>{t}</span>
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Remove slot ${t}`}
                    onClick={() => setSlots((c) => c.filter((x) => x !== t))}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
      )}

      <fieldset className={styles.participants}>
        <legend>Participants (optional)</legend>
        {eligible.length === 0 ? (
          <p className="caption">
            {type === 'defense'
              ? 'No project is waiting for a defense.'
              : 'No published project is available.'}
          </p>
        ) : (
          eligible.map((p) => (
            <Checkbox
              key={p.id}
              label={
                <span className={styles.participant}>
                  {p.name} · {p.teamName} <StatusBadge kind="project" value={p.status} />
                </span>
              }
              checked={picked.includes(p.id)}
              onChange={(e) =>
                setPicked((c) => (e.target.checked ? [...c, p.id] : c.filter((x) => x !== p.id)))
              }
            />
          ))
        )}
      </fieldset>

      {formError && (
        <Alert tone="error" title="Could not create the event">
          {formError}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={create.isPending}>
          Create event
        </Button>
        <Button onClick={onClose} disabled={create.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
