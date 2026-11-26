import userEvent from '@testing-library/user-event';
import { screen, within } from '@testing-library/react';
import { useState } from 'react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import {
  PageHeader,
  StatCard,
  FilterBar,
  ConfirmDialog,
  DataList,
  MasterDetail,
  StatusBadge,
  STATUS,
  NotificationItem,
  ErrorBoundary,
  isGenericLabel,
} from '..';
import { Button } from '@/components/ui';
import { setViewport } from '@/test/renderApp';
import { AppError, type Notification } from '@/types';
import { PROJECT_STATUS_LABEL } from '@/utils/strings';

describe('PageHeader / StatCard', () => {
  it('renders one h1, description and the single action', async () => {
    const { container } = renderUI(
      <PageHeader
        title="Tasks"
        description="Everything your team has to do."
        action={<Button variant="primary">New task</Button>}
        meta={<StatusBadge kind="health" value="at_risk" />}
      />,
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'New task' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
  it('StatCard shows label, value, helper and can be a link', async () => {
    const { container } = renderUI(
      <div>
        <StatCard
          label="Open tasks"
          value={7}
          helper="2 are overdue"
          tone="danger"
          to="/student/tasks"
        />
        <StatCard label="Progress" value="44%" />
      </div>,
    );
    expect(screen.getByRole('link', { name: /Open tasks/ })).toHaveAttribute(
      'href',
      '/student/tasks',
    );
    await expectNoA11yViolations(container);
  });
});

describe('FilterBar', () => {
  it('searches, shows removable chips, announces the count and resets', async () => {
    const onSearch = vi.fn();
    const onRemove = vi.fn();
    const onReset = vi.fn();
    const { container } = renderUI(
      <FilterBar
        search={{
          value: '',
          onChange: onSearch,
          label: 'Search projects',
          placeholder: 'Search by problem or technology',
        }}
        chips={[{ id: 'f', label: 'Field: AI', onRemove }]}
        onReset={onReset}
        resultCount="3 projects"
      />,
    );
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'a');
    expect(onSearch).toHaveBeenCalledWith('a');
    expect(screen.getByText('3 projects')).toHaveAttribute('aria-live', 'polite');
    await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Field: AI' }));
    expect(onRemove).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(onReset).toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
});

describe('ConfirmDialog', () => {
  it('rejects generic labels', () => {
    expect(isGenericLabel('OK')).toBe(true);
    expect(isGenericLabel(' Confirm. ')).toBe(true);
    expect(isGenericLabel('Withdraw project')).toBe(false);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      renderUI(
        <ConfirmDialog
          open
          onClose={() => {}}
          onConfirm={() => {}}
          title="Sure?"
          confirmLabel="OK"
        />,
      ),
    ).toThrow(/not a specific action/);
    vi.restoreAllMocks();
  });
  it('destructive: focus starts on Cancel, confirm runs the action and closes', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    function Demo() {
      const [open, setOpen] = useState(true);
      return (
        <ConfirmDialog
          open={open}
          onClose={() => setOpen(false)}
          onConfirm={onConfirm}
          title="Withdraw project"
          description="This hides it from companies."
          confirmLabel="Withdraw project"
        />
      );
    }
    const { container } = renderUI(<Demo />);
    const dialog = screen.getByRole('dialog', { name: 'Withdraw project' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await expectNoA11yViolations(container);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Withdraw project' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('stays open and shows the error when the action fails', async () => {
    const onConfirm = vi
      .fn()
      .mockRejectedValue(
        new AppError('CONFLICT', 'This member has open work. Nothing was changed.'),
      );
    const onClose = vi.fn();
    renderUI(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Remove member"
        confirmLabel="Remove member"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove member' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was changed');
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('DataList / MasterDetail', () => {
  const items = [
    {
      id: 'a',
      title: 'Team 04',
      subtitle: 'CareConnect AI',
      meta: <StatusBadge kind="health" value="late" />,
    },
    { id: 'b', title: 'Team 01', subtitle: 'Library Seat Finder' },
  ];
  function Demo() {
    const [sel, setSel] = useState<string | null>(null);
    return (
      <MasterDetail
        hasSelection={!!sel}
        onBack={() => setSel(null)}
        list={<DataList label="Teams" items={items} selectedId={sel} onSelect={setSel} />}
        detail={<p>Detail of {sel}</p>}
      />
    );
  }
  it('desktop: both columns, selected row has aria-current', async () => {
    setViewport(1280);
    const { container } = renderUI(<Demo />);
    await userEvent.click(screen.getByRole('button', { name: /Team 04/ }));
    expect(screen.getByRole('button', { name: /Team 04/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('Detail of a')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Teams' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
  it('mobile: one pane at a time with a Back button', async () => {
    setViewport(390);
    renderUI(<Demo />);
    expect(screen.queryByText(/Detail of/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Team 01/ }));
    expect(screen.getByText('Detail of b')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Teams' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to list' }));
    expect(screen.getByRole('list', { name: 'Teams' })).toBeInTheDocument();
    setViewport(1280);
  });
});

describe('StatusBadge', () => {
  it('has a label for every value of every enum (no raw ids on screen)', () => {
    for (const [kind, map] of Object.entries(STATUS)) {
      for (const [value, entry] of Object.entries(map)) {
        expect(entry.label, `${kind}.${value}`).toBeTruthy();
        expect(entry.label).not.toMatch(/_/);
      }
    }
  });
  it('matches the project status labels used elsewhere', () => {
    for (const [k, v] of Object.entries(PROJECT_STATUS_LABEL))
      expect(STATUS.project[k as keyof typeof STATUS.project].label).toBe(v);
  });
  it('renders text', async () => {
    const { container } = renderUI(<StatusBadge kind="contact" value="student_accepted" />);
    expect(screen.getByText('Team accepted')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

describe('NotificationItem', () => {
  const n: Notification = {
    id: 'n1',
    userId: 'u',
    type: 'report',
    title: 'Dr. Dalia read your weekly report',
    body: 'Week of last Sunday.',
    link: '/student/reports/weekly',
    read: false,
    createdAt: new Date().toISOString(),
  };
  it('marks unread in text, links to the screen and toggles read', async () => {
    const onToggle = vi.fn();
    const { container } = renderUI(
      <ul>
        <NotificationItem notification={n} onToggleRead={onToggle} />
      </ul>,
    );
    expect(screen.getByText('Unread')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: n.title })).toHaveAttribute('href', n.link);
    await userEvent.click(screen.getByRole('button', { name: /Mark as read/ }));
    expect(onToggle).toHaveBeenCalledWith('n1', true);
    await expectNoA11yViolations(container);
  });
});

describe('ErrorBoundary', () => {
  function Boom(): never {
    throw new Error('boom');
  }
  it('shows an error state with Try again instead of a blank page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderUI(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be shown/i);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
    vi.restoreAllMocks();
  });
});
