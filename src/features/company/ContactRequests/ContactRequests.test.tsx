import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { requestProgress } from './progress';

beforeEach(() => setViewport(1280));

describe('Company contact requests', () => {
  it('maps every status to a step and never gives a decline reason', () => {
    expect(requestProgress('pending').current).toBe(1);
    expect(requestProgress('student_accepted').current).toBe(2);
    expect(requestProgress('approved').current).toBe(4);
    expect(requestProgress('declined').closed).toBe(true);
    expect(requestProgress('student_declined').message).toMatch(/not taken forward/);
    expect(requestProgress('approved').message).toMatch(/college will contact you/);
  });

  it('opens the four-step progress panel', async () => {
    const user = userEvent.setup();
    await renderApp('/company/requests', DEMO.company);
    await screen.findByRole('heading', { level: 1, name: 'Applications / Requests' });
    const btn = (await screen.findAllByRole('button', { name: /View progress/ }))[0];
    await user.click(btn);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Request sent');
    expect(dialog).toHaveTextContent('Student response');
    expect(dialog).toHaveTextContent('College review');
    expect(dialog).toHaveTextContent('Contact arranged');
    // the page and the dialog never show student contact details (the footer's college address is allowed)
    expect(screen.getByRole('main')).not.toHaveTextContent(/@fci\.kfs\.edu\.eg/);
    expect(dialog).not.toHaveTextContent(/@fci\.kfs\.edu\.eg/);
  });
});
