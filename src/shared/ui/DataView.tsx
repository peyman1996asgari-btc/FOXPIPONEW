import type { ReactNode } from 'react';
import { useSizeClass } from '@/shared/layout/useSizeClass';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Skeleton } from './Skeleton';
import styles from './DataView.module.css';

export interface DataColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

export interface DataViewProps<T> {
  /** Visually hidden table caption (also the accessible name of the list on compact screens). */
  caption: string;
  columns: DataColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  error?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  errorTitle: string;
  retryLabel: string;
  onRetry?: () => void;
}

/** Data list with the four required states. A real table from medium up, a card list on compact screens. */
export function DataView<T>({
  caption,
  columns,
  rows,
  getRowKey,
  loading = false,
  error = false,
  emptyTitle,
  emptyDescription,
  errorTitle,
  retryLabel,
  onRetry,
}: DataViewProps<T>) {
  const sizeClass = useSizeClass();

  if (loading) {
    return (
      <div className={styles.loading} role="status" aria-busy="true">
        <Skeleton height="2.5em" />
        <Skeleton height="2.5em" />
        <Skeleton height="2.5em" />
      </div>
    );
  }
  if (error) {
    return <ErrorState title={errorTitle} retryLabel={retryLabel} onRetry={onRetry} />;
  }
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  if (sizeClass === 'compact') {
    return (
      <ul className={styles.list} aria-label={caption}>
        {rows.map((row) => (
          <li key={getRowKey(row)} className={styles.card}>
            {columns.map((column) => (
              <div key={column.key} className={styles.field}>
                <span className={styles.label}>{column.header}</span>
                <p className={styles.value}>{column.render(row)}</p>
              </div>
            ))}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className={styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={column.key}>{column.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
