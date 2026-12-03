import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db, getMockSession, setMockSession } from '@/services/mock/db';
import { communicationApi } from '@/services/api';
import { readSeen, unreadSince } from '@/utils/chatUnread';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Team chat', () => {
  it('shows the team, the supervisor and the latest messages, and has no axe violations', async () => {
    const { container } = await renderApp('/student/chat', DEMO.student);
    expect(await screen.findByRole('heading', { level: 1, name: 'Team chat' })).toBeInTheDocument();
    expect(screen.getByText(/Dr\. Dalia Ibrahim/)).toBeInTheDocument();
    const log = await screen.findByRole('log', { name: 'Messages' });
    expect(within(log).getAllByRole('listitem').length).toBeGreaterThan(20);
    expect(screen.getByRole('button', { name: 'Attach a file' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('loads older messages on request', async () => {
    const user = userEvent.setup();
    await renderApp('/student/chat', DEMO.student);
    const log = await screen.findByRole('log', { name: 'Messages' });
    const before = within(log).getAllByText(/^(You|Nour|Omar|Youssef|Mariam)/).length;
    await user.click(screen.getByRole('button', { name: /Load older messages \(20 earlier\)/ }));
    await waitFor(() =>
      expect(within(log).getAllByText(/^(You|Nour|Omar|Youssef|Mariam)/).length).toBeGreaterThan(
        before,
      ),
    );
    expect(screen.queryByRole('button', { name: /Load older/ })).not.toBeInTheDocument();
  });

  it('sends a message that persists in the mock db', async () => {
    const user = userEvent.setup();
    await renderApp('/student/chat', DEMO.student);
    await screen.findByRole('log', { name: 'Messages' });
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Demo is ready{Enter}');
    await waitFor(() => expect(screen.getByText('Demo is ready')).toBeInTheDocument());
    expect(db().chat.some((m) => m.body === 'Demo is ready')).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('');
  });

  it('keeps a failed message, offers Retry, and delivers it on retry', async () => {
    const user = userEvent.setup();
    await renderApp('/student/chat', DEMO.student);
    await screen.findByRole('log', { name: 'Messages' });
    const session = getMockSession();
    setMockSession(null); // the server rejects the send
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Please retry me');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/Not sent\./)).toBeInTheDocument();
    expect(screen.getByText('Please retry me')).toBeInTheDocument();
    setMockSession(session);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByText(/Not sent\./)).not.toBeInTheDocument());
    expect(db().chat.filter((m) => m.body === 'Please retry me')).toHaveLength(1);
  });

  it('asks for a message instead of sending an empty one', async () => {
    const user = userEvent.setup();
    await renderApp('/student/chat', DEMO.student);
    await screen.findByRole('log', { name: 'Messages' });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Write a message first.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Message/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('a student without a team gets one safe next action', async () => {
    await renderApp('/student/chat', DEMO.student2);
    expect(
      await screen.findByRole('heading', { name: 'You are not in a team yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a project' })).toBeInTheDocument();
  });

  it('counts new messages from other people since you last looked', async () => {
    await renderApp('/student/chat', DEMO.student);
    await screen.findByRole('log', { name: 'Messages' });
    const me = getMockSession()!;
    expect(readSeen(me, 'team-04')).toBeTruthy();
    const msgs = await communicationApi.listChat('team-04');
    expect(unreadSince(msgs, me, 'team-04')).toBe(0);
    db().chat.push({
      id: 'c-new',
      teamId: 'team-04',
      authorId: 'u-omar',
      authorName: 'Omar Salah',
      body: 'New from Omar',
      sentAt: new Date(Date.now() + 1000).toISOString(),
    });
    expect(unreadSince(await communicationApi.listChat('team-04'), me, 'team-04')).toBe(1);
  });
});

describe('Q&A', () => {
  it('lists the three threads with Open/Answered as text and shows answers to the team', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/student/qa', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Questions and answers' }),
    ).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Questions' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getAllByText(/^(Open|Answered)$/).length).toBe(3);
    await user.click(within(list).getByRole('button', { name: /open-source SMS gateway/ }));
    expect(
      await screen.findByRole('heading', { level: 2, name: /open-source SMS gateway/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/document the choice and test delivery/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('asks a question through a dialog, validates inline and selects the new thread', async () => {
    const user = userEvent.setup();
    await renderApp('/student/qa', DEMO.student);
    await screen.findByRole('list', { name: 'Questions' });
    await user.click(screen.getByRole('button', { name: 'Ask a question' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ask a question' });
    await user.click(within(dialog).getByRole('button', { name: 'Send question' }));
    expect(await within(dialog).findByText(/at least 5 characters/)).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: /Question/ })).toHaveFocus();
    await user.type(
      within(dialog).getByRole('textbox', { name: /Question/ }),
      'Who owns the SMS budget?',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Send question' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db().questions.some((q) => q.title === 'Who owns the SMS budget?')).toBe(true);
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Who owns the SMS budget?' }),
    ).toBeInTheDocument();
  });

  it('posts a reply visible to the whole team', async () => {
    const user = userEvent.setup();
    await renderApp('/student/qa', DEMO.student);
    const list = await screen.findByRole('list', { name: 'Questions' });
    await user.click(within(list).getAllByRole('button')[0]);
    await user.type(
      await screen.findByRole('textbox', { name: /Your reply/ }),
      'We agree with this.',
    );
    await user.click(screen.getByRole('button', { name: 'Post reply' }));
    await waitFor(() =>
      expect(
        db().questions.some((q) => q.answers.some((a) => a.body === 'We agree with this.')),
      ).toBe(true),
    );
  });

  it('uses an accordion with expanded/collapsed state on mobile', async () => {
    setViewport(390);
    const user = userEvent.setup();
    await renderApp('/student/qa', DEMO.student);
    await screen.findByRole('heading', { level: 1, name: 'Questions and answers' });
    const first = await within(screen.getByRole('main')).findByRole('button', {
      name: /open-source SMS gateway/,
    });
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: /Your reply/ })).toBeInTheDocument();
  });
});
