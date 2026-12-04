import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const OMAR = 'omar.salah@fci.kfs.edu.eg';
const YOUSSEF = 'youssef.ali@fci.kfs.edu.eg';

beforeEach(() => setViewport(1280));

const team4 = () => db().tasks.filter((t) => t.teamId === 'team-04');
const count = (status: string) => team4().filter((t) => t.status === status).length;
const sheet = async () => within(await screen.findByRole('dialog'));

describe('Tasks: board and list', () => {
  it('shows the three columns with counts and the project progress', async () => {
    const { container } = await renderApp('/student/tasks', DEMO.student);
    expect(await screen.findByRole('heading', { level: 1, name: 'Tasks' })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: `To do (${count('todo')})` }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: `In progress (${count('in_progress')})` }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: `Done (${count('done')})` })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Project progress' })).toHaveAttribute(
      'aria-valuenow',
      '44',
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('toggles to the list view and back', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', DEMO.student);
    await screen.findByRole('heading', { name: /^To do/ });
    await user.click(screen.getByRole('radio', { name: 'List' }));
    const table = await screen.findByRole('table', { name: 'All team tasks' });
    expect(
      within(table).getByRole('rowheader', { name: 'Build the chat interface' }),
    ).toBeVisible();
    await user.click(screen.getByRole('radio', { name: 'Board' }));
    expect(await screen.findByRole('heading', { name: /^To do/ })).toBeInTheDocument();
  });

  it('"My tasks" keeps only the tasks assigned to me', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', OMAR);
    await screen.findByRole('heading', { name: /^To do/ });
    await user.click(screen.getByRole('radio', { name: 'My tasks' }));
    const mine = team4().filter((t) => t.assigneeId === 'u-omar' && t.status === 'todo').length;
    expect(await screen.findByRole('heading', { name: `To do (${mine})` })).toBeInTheDocument();
  });
});

describe('Tasks: leader creates a task', () => {
  it('validates, then adds the task and updates progress', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'New task' }));

    const form = await sheet();
    await user.click(form.getByRole('button', { name: 'Create task' }));
    expect(await form.findByText('Choose a phase.')).toBeInTheDocument();
    expect(form.getByText('Give the task a title.')).toBeInTheDocument();
    expect(form.getByText('Choose a due date.')).toBeInTheDocument();
    expect(form.getByLabelText(/^Phase/)).toHaveFocus();

    await user.selectOptions(form.getByLabelText(/^Phase/), 'Testing');
    await user.type(form.getByLabelText(/^Title/), 'Run accessibility tests');
    await user.type(form.getByLabelText(/^Due date/), '2027-02-01');
    await user.selectOptions(form.getByLabelText('Assigned to'), 'u-omar');
    await user.click(form.getByRole('button', { name: 'Create task' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Run accessibility tests')).toBeInTheDocument();
    expect(screen.getAllByText(/8 of 19 tasks done/)).not.toHaveLength(0);
    expect(team4().find((t) => t.title === 'Run accessibility tests')?.assigneeId).toBe('u-omar');
  });

  it('members cannot add tasks', async () => {
    await renderApp('/student/tasks', OMAR);
    await screen.findByRole('heading', { name: /^To do/ });
    expect(screen.queryByRole('button', { name: 'New task' })).not.toBeInTheDocument();
  });
});

describe('Tasks: members update their own tasks', () => {
  it('only shows Update on tasks assigned to the member', async () => {
    await renderApp('/student/tasks', OMAR);
    expect(
      await screen.findByRole('button', { name: 'Update Review the design with the supervisor' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Update Define the SMS reminder rules' }),
    ).not.toBeInTheDocument();
  });

  it('Done needs a completion note, explained on screen', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', OMAR);
    await user.click(
      await screen.findByRole('button', { name: 'Update Review the design with the supervisor' }),
    );
    const form = await sheet();
    await user.selectOptions(form.getByLabelText('Status'), 'done');
    expect(form.getByText(/Why we ask/)).toBeInTheDocument();

    await user.click(form.getByRole('button', { name: 'Save update' }));
    expect(
      await form.findByText('Add a short note or a link that shows what you finished.'),
    ).toBeInTheDocument();
    expect(form.getByLabelText(/^Completion note/)).toHaveFocus();

    await user.type(form.getByLabelText(/^Completion note/), 'Reviewed with Dr. Dalia on Sunday');
    await user.click(form.getByRole('button', { name: 'Save update' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(
      await screen.findByRole('heading', { name: `Done (${count('done')})` }),
    ).toBeInTheDocument();
    expect(count('done')).toBe(9);
    expect(screen.getAllByText(/9 of 18 tasks done/)).not.toHaveLength(0);
    expect(screen.getByRole('progressbar', { name: 'Project progress' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
  });

  it('finishing an overdue task after its due date marks it Late', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', YOUSSEF);
    await user.click(
      await screen.findByRole('button', { name: 'Update Define the SMS reminder rules' }),
    );
    const form = await sheet();
    await user.selectOptions(form.getByLabelText('Status'), 'done');
    expect(form.getByText('This task is past its due date')).toBeInTheDocument();
    await user.type(form.getByLabelText(/^Completion note/), 'https://example.org/private-doc');
    await user.click(form.getByRole('button', { name: 'Save update' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const t = team4().find((x) => x.title === 'Define the SMS reminder rules')!;
    expect(t.isLate).toBe(true);
    expect(await screen.findAllByText('Late')).not.toHaveLength(0);
  });

  it('shows an Overdue badge on open tasks past their due date', async () => {
    await renderApp('/student/tasks', DEMO.student);
    expect((await screen.findAllByText('Overdue')).length).toBeGreaterThan(0);
  });
});

describe('Tasks: no team', () => {
  it('points a student without a team to the dashboard', async () => {
    await renderApp('/student/tasks', DEMO.student2);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You are not in a team yet' }),
    ).toBeInTheDocument();
  });
});
