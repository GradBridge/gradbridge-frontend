import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import {
  AccessDeniedState,
  EmptyState,
  ErrorState,
  LoadingState,
  PendingState,
  QueryState,
} from '.';
import { AppError } from '@/types';
import { Button } from '@/components/ui';

describe('page states', () => {
  it('Loading announces once and hides the skeletons', async () => {
    const { container } = renderUI(<LoadingState variant="cards" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(3);
    await expectNoA11yViolations(container);
  });
  it('Error says what happened and retries', async () => {
    const retry = vi.fn();
    const { container } = renderUI(
      <ErrorState
        error={new AppError('NETWORK', 'We could not reach the server. Nothing was changed.')}
        onRetry={retry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was changed');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
  it('Access denied and Pending render accessibly', async () => {
    const { container } = renderUI(
      <div>
        <AccessDeniedState headingLevel={2} action={<Button>Go home</Button>} />
        <PendingState title="Waiting for the college">
          The team accepted. The college will contact them.
        </PendingState>
        <EmptyState title="Nothing here yet" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('QueryState', () => {
  const base = { refetch: vi.fn(), error: null, isError: false };
  it('walks loading → error → empty → content', () => {
    const { rerender } = renderUI(
      <QueryState query={{ ...base, data: undefined, isPending: true }}>
        {() => <p>content</p>}
      </QueryState>,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(
      <QueryState
        query={{
          ...base,
          data: undefined,
          isPending: false,
          isError: true,
          error: new AppError('NETWORK', 'Offline. Nothing was changed.'),
        }}
      >
        {() => <p>content</p>}
      </QueryState>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Offline');
    rerender(
      <QueryState
        query={{ ...base, data: [], isPending: false }}
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No items" />}
      >
        {() => <p>content</p>}
      </QueryState>,
    );
    expect(screen.getByRole('heading', { name: 'No items' })).toBeInTheDocument();
    rerender(
      <QueryState query={{ ...base, data: [1], isPending: false }} isEmpty={(d) => d.length === 0}>
        {(d) => <p>{d.length} item</p>}
      </QueryState>,
    );
    expect(screen.getByText('1 item')).toBeInTheDocument();
  });
});
