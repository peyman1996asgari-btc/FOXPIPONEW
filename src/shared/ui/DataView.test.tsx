import { renderToString } from 'react-dom/server';
import { expect, test } from 'vitest';
import { DataView } from './DataView';
import type { DataColumn } from './DataView';

interface Row {
  id: string;
  name: string;
}

const columns: DataColumn<Row>[] = [{ key: 'name', header: 'Name', render: (row) => row.name }];
const base = {
  caption: 'People',
  columns,
  getRowKey: (row: Row) => row.id,
  emptyTitle: 'Nothing',
  errorTitle: 'Broken',
  retryLabel: 'Retry',
};

test('loading state shows a busy status and no rows', () => {
  const html = renderToString(<DataView {...base} rows={[{ id: '1', name: 'Ada' }]} loading />);
  expect(html).toContain('aria-busy="true"');
  expect(html).not.toContain('Ada');
});

test('error state shows the title and a retry button', () => {
  const html = renderToString(<DataView {...base} rows={[]} error onRetry={() => undefined} />);
  expect(html).toContain('role="alert"');
  expect(html).toContain('Broken');
  expect(html).toContain('Retry');
});

test('empty state shows the empty title', () => {
  const html = renderToString(<DataView {...base} rows={[]} />);
  expect(html).toContain('Nothing');
});

test('content state renders the rows (card list during server rendering, which is the compact size)', () => {
  const html = renderToString(<DataView {...base} rows={[{ id: '1', name: 'Ada' }]} />);
  expect(html).toContain('Ada');
  expect(html).toContain('<li');
});
