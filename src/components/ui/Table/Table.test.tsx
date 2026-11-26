import userEvent from '@testing-library/user-event';
import { screen, within } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Table, type Column } from './Table';

interface Row {
  id: string;
  name: string;
  progress: number;
}
const rows: Row[] = [
  { id: '1', name: 'Team 01', progress: 40 },
  { id: '2', name: 'Team 02', progress: 80 },
];
const columns: Column<Row>[] = [
  { key: 'name', header: 'Team', rowHeader: true, sortable: true, render: (r) => r.name },
  { key: 'progress', header: 'Progress', sortable: true, render: (r) => `${r.progress}%` },
];

describe('Table', () => {
  it('uses th scope, aria-sort and fires sort changes', async () => {
    const onSort = vi.fn();
    const { container } = renderUI(
      <Table
        caption="Teams"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        sort={{ key: 'name', direction: 'asc' }}
        onSortChange={onSort}
        rowActions={(r) => <button type="button">Open {r.name}</button>}
      />,
    );
    const table = screen.getByRole('table', { name: 'Teams' });
    expect(within(table).getAllByRole('columnheader')[0]).toHaveAttribute('aria-sort', 'ascending');
    expect(within(table).getByRole('rowheader', { name: 'Team 01' })).toHaveAttribute(
      'scope',
      'row',
    );
    await userEvent.click(screen.getByRole('button', { name: /Progress/ }));
    expect(onSort).toHaveBeenCalledWith({ key: 'progress', direction: 'asc' });
    await expectNoA11yViolations(container);
  });
  it('shows the empty slot when there are no rows', () => {
    renderUI(
      <Table
        caption="Teams"
        columns={columns}
        rows={[]}
        rowKey={(r) => r.id}
        empty={<p>Nothing here</p>}
      />,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});
