import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });

describe('About', () => {
  it('has the wireframe content: what it is, three steps, contact block with the e-mail', async () => {
    const { container } = await renderApp('/about');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'About GradBridge' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'What is GradBridge?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: /Students build and defend/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /Doctor approves/ })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: /Companies show interest/ }),
    ).toBeInTheDocument();
    const contact = document.getElementById('contact')!;
    expect(
      screen.getAllByRole('link', { name: 'projects@fci.kfs.edu.eg' }).length,
    ).toBeGreaterThanOrEqual(2);
    expect(within(contact).getByRole('link', { name: 'projects@fci.kfs.edu.eg' })).toHaveAttribute(
      'href',
      'mailto:projects@fci.kfs.edu.eg',
    );
    expect(document.getElementById('privacy')).not.toBeNull();
    expect(document.getElementById('accessibility')).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('the #contact anchor scrolls to and focuses the contact block', async () => {
    const spy = vi.spyOn(window.HTMLElement.prototype, 'scrollIntoView');
    await renderApp('/about#contact');
    await screen.findByRole('heading', { level: 1, name: 'About GradBridge' });
    await waitFor(() => expect(document.getElementById('contact')).toHaveFocus());
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('sidebar Help and the footer links reach the anchors', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/', DEMO.student);
    await screen.findByRole('heading', { level: 1 });
    await user.click(
      within(screen.getByRole('navigation', { name: 'Account' })).getByRole('link', {
        name: 'Help',
      }),
    );
    await waitFor(() => expect(router.state.location.hash).toBe('#contact'));
    await waitFor(() => expect(document.getElementById('contact')).toHaveFocus());
    await user.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Privacy' }),
    );
    await waitFor(() => expect(document.getElementById('privacy')).toHaveFocus());
  });
});
