import type { AdminModifier } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';
import { formatDate } from './format.ts';
import { CommentEditor, NoteDot, StatusSelect } from './review.tsx';
import { Rows } from './rows.tsx';
import { type Save, useRows } from './use-rows.ts';

const columns = (save: Save<AdminModifier>): Column<AdminModifier>[] => [
  {
    label: 'Nom',
    value: (modifier) => modifier.name,
    render: (modifier) => (
      <>
        <NoteDot item={modifier} />
        {modifier.name}
      </>
    ),
  },
  { label: 'Description', value: (modifier) => modifier.description },
  { label: 'Joueurs min.', value: (modifier) => modifier.minPlayers, align: 'right' },
  { label: 'Statut', value: (modifier) => modifier.status, render: (modifier) => <StatusSelect row={modifier} save={save} /> },
  { label: 'Créé le', value: (modifier) => formatDate(modifier.createdAt), nowrap: true },
];

const filters: Filter<AdminModifier>[] = [
  { label: 'Joueurs min.', param: 'minPlayers', value: (modifier) => modifier.minPlayers },
  { label: 'Statut', param: 'status', value: (modifier) => modifier.status },
];

const details = (save: Save<AdminModifier>): Detail<AdminModifier>[] => [
  { label: 'Commentaire', value: (modifier) => <CommentEditor row={modifier} save={save} /> },
  { label: 'Modifié le', value: (modifier) => formatDate(modifier.updatedAt) },
  { label: 'Identifiant', value: (modifier) => modifier.id },
];

export function ModifiersPage() {
  const { state, save } = useRows<AdminModifier>('/api/modifiers');

  return (
    <Rows state={state}>
      {(rows) => (
        <DataTable
          rows={rows}
          rowKey={(modifier) => modifier.id}
          columns={columns(save)}
          filters={filters}
          details={details(save)}
        />
      )}
    </Rows>
  );
}
