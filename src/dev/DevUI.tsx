import { useState, type ReactNode } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  Pagination,
  ProgressBar,
  Radio,
  RadioGroup,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  Stepper,
  Switch,
  Table,
  Tabs,
  Textarea,
  ToastProvider,
  buttonStyles,
  type SortState,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import styles from './DevUI.module.css';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h2 id={id}>{title}</h2>
      <div className={styles.row}>{children}</div>
    </section>
  );
}

interface Row {
  id: string;
  team: string;
  progress: number;
}
const ROWS: Row[] = [
  { id: '1', team: 'Team 04 · CareConnect AI', progress: 52 },
  { id: '2', team: 'Team 02 · SupplySignal', progress: 78 },
  { id: '3', team: 'Team 05 · PulseFit IoT', progress: 21 },
];

function Showcase() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [sw, setSw] = useState(true);
  const [seg, setSeg] = useState('pending');
  const [page, setPage] = useState(1);
  const [step, setStep] = useState(1);
  const [sort, setSort] = useState<SortState>({ key: 'team', direction: 'asc' });
  const sorted = [...ROWS].sort(
    (a, b) =>
      (sort.key === 'team' ? a.team.localeCompare(b.team) : a.progress - b.progress) *
      (sort.direction === 'asc' ? 1 : -1),
  );

  return (
    <main id="main" className={styles.page}>
      <h1>GradShark UI kit</h1>
      <p className="caption">Dev-only showcase of every shared component and state.</p>

      <Section id="buttons" title="Button">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="tertiary">Tertiary</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="primary" size="lg">
          Large
        </Button>
        <Button variant="primary" loading>
          Saving
        </Button>
        <Button variant="secondary" disabled>
          Disabled
        </Button>
        <Button iconOnly aria-label="Add item">
          <Plus size={20} aria-hidden="true" />
        </Button>
        <Button leftIcon={<Plus size={18} aria-hidden="true" />}>With icon</Button>
        <a href="#buttons" className={buttonStyles('secondary')}>
          Link as button
        </a>
      </Section>

      <Section id="fields" title="Input / Select / Textarea / FormField">
        <Input
          label="Search by problem"
          prefixIcon={<Search size={18} />}
          placeholder="e.g. long clinic waits"
        />
        <Input label="Email" hint="Use your college email" required />
        <Input
          label="Email (error)"
          error="Enter a valid college email"
          defaultValue="nour@gmail"
        />
        <Input label="Disabled" disabled defaultValue="Locked" />
        <Select label="Field" hint="Pick one">
          <option>AI</option>
          <option>Web</option>
          <option>Data</option>
          <option>IoT</option>
        </Select>
        <Select label="Field (error)" error="Choose a field">
          <option value="">Choose…</option>
        </Select>
        <Textarea label="Blockers" hint="Optional" />
        <Textarea label="Blockers (error)" error="Please add a short note" />
      </Section>

      <Section id="choices" title="Checkbox / Radio / Switch">
        <div>
          <Checkbox label="Remember me" />
          <Checkbox label="Checked" defaultChecked />
          <Checkbox label="Disabled" disabled />
          <Checkbox label="I consent to publish" error="Consent is required" />
        </div>
        <RadioGroup legend="Privacy level" required hint="Radio card variant">
          <Radio
            name="priv"
            value="public"
            variant="card"
            label="Public"
            description="Anyone can find it."
            defaultChecked
          />
          <Radio
            name="priv"
            value="college"
            variant="card"
            label="College only"
            description="Only the college."
          />
          <Radio
            name="priv"
            value="private"
            variant="card"
            label="Private"
            description="Only your team."
            disabled
          />
        </RadioGroup>
        <Switch
          label="Email notifications"
          description="A weekly digest"
          checked={sw}
          onChange={setSw}
        />
      </Section>

      <Section id="badges" title="Badge">
        <Badge tone="success">On track</Badge>
        <Badge tone="warning">At risk</Badge>
        <Badge tone="danger">Late</Badge>
        <Badge tone="info">Pending</Badge>
        <Badge tone="neutral">Draft</Badge>
      </Section>

      <Section id="cards" title="Card">
        <Card header="Plain card" footer="Footer slot">
          Body content
        </Card>
        <Card to="#cards">
          <strong>Clickable card</strong>
          <p>The whole card is one link.</p>
        </Card>
      </Section>

      <Section id="overlays" title="Modal / Sheet / Toast">
        <Button onClick={() => setModal(true)}>Open modal</Button>
        <Button onClick={() => setSheet(true)}>Open sheet</Button>
        <Button onClick={() => toast.success('Saved', 'Your preferences were updated.')}>
          Success toast
        </Button>
        <Button onClick={() => toast.error('Could not save', 'Nothing was changed. Try again.')}>
          Error toast
        </Button>
        <Modal
          open={modal}
          onClose={() => setModal(false)}
          title="Remove member"
          description="Their open tasks will become unassigned."
          footer={
            <>
              <Button onClick={() => setModal(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setModal(false)}>
                Remove member
              </Button>
            </>
          }
        >
          <p>Nour Hassan will lose access to the team workspace.</p>
        </Modal>
        <Sheet
          open={sheet}
          onClose={() => setSheet(false)}
          title="New task"
          footer={
            <>
              <Button onClick={() => setSheet(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setSheet(false)}>
                Create task
              </Button>
            </>
          }
        >
          <Input label="Title" required />
          <Textarea label="Description" />
        </Sheet>
      </Section>

      <Section id="nav" title="Tabs / SegmentedControl / Stepper / Pagination">
        <Tabs
          label="Progress views"
          tabs={[
            { id: 'o', label: 'Overview', content: <p>Overview panel</p> },
            { id: 't', label: 'Timeline', content: <p>Timeline panel</p> },
            { id: 'p', label: 'Participation', content: <p>Participation panel</p> },
          ]}
        />
        <SegmentedControl
          label="Review filter"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' },
          ]}
        />
        <div className={styles.full}>
          <Stepper
            current={step}
            steps={[
              { id: '1', label: 'Information' },
              { id: '2', label: 'Files' },
              { id: '3', label: 'Privacy' },
              { id: '4', label: 'Review' },
            ]}
          />
          <div className={styles.row}>
            <Button onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</Button>
            <Button variant="primary" onClick={() => setStep((s) => Math.min(3, s + 1))}>
              Next
            </Button>
          </div>
        </div>
        <Pagination page={page} pageSize={6} total={26} onPageChange={setPage} />
      </Section>

      <Section id="table" title="Table (cards at ≤ 600px)">
        <div className={styles.full}>
          <Table
            caption="Assigned projects"
            rowKey={(r) => r.id}
            rows={ROWS.length ? sorted : []}
            sort={sort}
            onSortChange={setSort}
            columns={[
              {
                key: 'team',
                header: 'Team',
                rowHeader: true,
                sortable: true,
                render: (r) => r.team,
              },
              {
                key: 'progress',
                header: 'Progress',
                sortable: true,
                render: (r) => <ProgressBar value={r.progress} label={`${r.team} progress`} />,
              },
              {
                key: 'health',
                header: 'Health',
                render: (r) =>
                  r.progress < 30 ? (
                    <Badge tone="danger">Late</Badge>
                  ) : r.progress < 60 ? (
                    <Badge tone="warning">At risk</Badge>
                  ) : (
                    <Badge tone="success">On track</Badge>
                  ),
              },
            ]}
            rowActions={(r) => (
              <Dropdown
                label={`Actions for ${r.team}`}
                items={[
                  { id: 'open', label: 'Open', onSelect: () => {} },
                  { id: 'rm', label: 'Remove', danger: true, onSelect: () => {} },
                ]}
              />
            )}
          />
        </div>
        <div className={styles.full}>
          <Table
            caption="Empty table"
            rowKey={(r: Row) => r.id}
            rows={[]}
            columns={[{ key: 'a', header: 'A', render: () => null }]}
            empty={
              <EmptyState
                title="No teams yet"
                description="Teams appear here after a doctor accepts a request."
              />
            }
          />
        </div>
      </Section>

      <Section
        id="feedback"
        title="Alert / ProgressBar / Avatar / EmptyState / Skeleton / Accordion"
      >
        <div className={styles.full}>
          <Alert tone="info" title="Heads up">
            Informational message.
          </Alert>
          <Alert tone="success" title="Saved">
            Report sent to Dr. Dalia Ibrahim.
          </Alert>
          <Alert tone="warning" title="3 tasks are still open">
            You can still submit.
          </Alert>
          <Alert
            tone="error"
            title="Could not load"
            action={<Button variant="secondary">Try again</Button>}
          >
            Nothing was changed.
          </Alert>
        </div>
        <div className={styles.full}>
          <ProgressBar value={80} label="On track" tone="success" />
          <ProgressBar value={45} label="At risk" tone="warning" />
          <ProgressBar value={15} label="Late" tone="danger" />
        </div>
        <Avatar name="Dr. Dalia Ibrahim" size="sm" />
        <Avatar name="Nour Hassan" />
        <Avatar name="Omar Salah" size="lg" />
        <EmptyState
          title="No projects match"
          description="Try removing a filter."
          action={<Button variant="primary">Reset filters</Button>}
        />
        <div className={styles.full}>
          <Skeleton lines={3} />
          <Skeleton variant="rect" />
        </div>
        <div className={styles.full}>
          <Accordion
            type="multiple"
            defaultOpen={['a']}
            items={[
              { id: 'a', title: 'How it is calculated', content: <p>Done tasks ÷ all tasks.</p> },
              { id: 'b', title: 'Who sees what', content: <p>Only your team and supervisor.</p> },
            ]}
          />
        </div>
      </Section>
      {/* Shared patterns from task 0.7 are appended below */}
      <div id="patterns" />
    </main>
  );
}

export default function DevUI() {
  return (
    <ToastProvider>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Showcase />
    </ToastProvider>
  );
}
