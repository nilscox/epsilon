import { STATUSES } from '../database/schema.ts';
import type { AdminModifier } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';
import { Field, FormButtons, NumberInput, Select, TextArea, TextInput } from './form.tsx';
import { formatDate } from './format.ts';
import { NoteDot, StatusSelect } from './review.tsx';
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

const details: Detail<AdminModifier>[] = [
  { label: 'Commentaire', value: (modifier) => modifier.comment },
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
          details={details}
          editor={(modifier, close) => <ModifierEditor modifier={modifier} save={save} close={close} />}
        />
      )}
    </Rows>
  );
}

function ModifierEditor({ modifier, save, close }: { modifier: AdminModifier; save: Save<AdminModifier>; close: () => void }) {
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const text = (name: string) => (form.get(name) as string).trim();

    save(modifier, {
      name: text('name'),
      minPlayers: Number(text('minPlayers')),
      status: text('status') as AdminModifier['status'],
      description: text('description'),
      comment: text('comment') || null,
    })
      .then(close)
      .catch((error: unknown) => alert(String(error)));
  };

  return (
    <form onSubmit={submit} className="stack max-w-4xl gap-3">
      <div className="grid grid-cols-3 gap-x-4">
        <Field label="Nom">
          <TextInput name="name" defaultValue={modifier.name} />
        </Field>
        <Field label="Joueurs min.">
          <NumberInput name="minPlayers" defaultValue={modifier.minPlayers} />
        </Field>
        <Field label="Statut">
          <Select name="status" defaultValue={modifier.status} options={STATUSES} />
        </Field>
      </div>

      <Field label="Description">
        <TextArea name="description" defaultValue={modifier.description} />
      </Field>
      <Field label="Commentaire">
        <TextArea name="comment" defaultValue={modifier.comment ?? ''} />
      </Field>

      <FormButtons onCancel={close} />
    </form>
  );
}
