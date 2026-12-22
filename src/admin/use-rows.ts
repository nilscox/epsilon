import { useCallback, useEffect, useState } from 'react';

export type RowsState<Row> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; rows: Row[] };

// Sends the changed fields to the admin API and puts the returned row in place of the old one.
export type Save<Row> = (row: Row, fields: Partial<Row>) => Promise<void>;

export function useRows<Row extends { id: string }>(url: string): { state: RowsState<Row>; save: Save<Row> } {
  const [state, setState] = useState<RowsState<Row>>({ status: 'loading' });

  const save = useCallback<Save<Row>>(
    async (row, fields) => {
      const response = await fetch(`${url}/${row.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });

      if (!response.ok) {
        throw new Error(`${url}/${row.id}: ${response.status} ${await response.text()}`);
      }

      const updated = (await response.json()) as Row;

      setState((current) =>
        current.status === 'ready'
          ? { ...current, rows: current.rows.map((candidate) => (candidate.id === updated.id ? updated : candidate)) }
          : current,
      );
    },
    [url],
  );

  useEffect(() => {
    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`${url}: ${response.status} ${response.statusText}`);
        }

        return response.json() as Promise<Row[]>;
      })
      .then((rows) => setState({ status: 'ready', rows }))
      .catch((error: unknown) => setState({ status: 'error', message: String(error) }));
  }, [url]);

  return { state, save };
}
