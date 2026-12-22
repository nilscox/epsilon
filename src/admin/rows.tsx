import type { RowsState } from './use-rows.ts';

export function Rows<Row>({ state, children }: { state: RowsState<Row>; children: (rows: Row[]) => React.ReactNode }) {
  if (state.status === 'loading') {
    return <p className="text-muted">Chargement…</p>;
  }

  if (state.status === 'error') {
    return <p className="text-accent">{state.message}</p>;
  }

  return children(state.rows);
}
