import { clsx } from 'clsx';
import { useEffect, useState } from 'react';

import type { AdminCard, AdminModifier } from './admin-types.ts';
import { type Column, DataTable } from './data-table.tsx';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const formatDate = (iso: string) => dateFormat.format(new Date(iso));

const cardColumns: Column<AdminCard>[] = [
  { label: 'N°', value: (card) => card.number, align: 'right' },
  { label: 'Question', value: (card) => card.question },
  { label: 'Valeur', value: (card) => card.value, align: 'right', secret: true },
  { label: 'Unité', value: (card) => card.unit, nowrap: true },
  { label: 'Domaine', value: (card) => card.domain, filterable: true },
  { label: 'Type', value: (card) => card.kind, filterable: true },
  { label: 'Familiarité', value: (card) => card.familiarity, filterable: true },
  { label: 'Statut', value: (card) => card.status, filterable: true },
  { label: 'Commentaire', value: (card) => card.comment },
  { label: 'Modèle', value: (card) => card.model, filterable: true, nowrap: true },
  { label: 'Créée le', value: (card) => formatDate(card.createdAt), nowrap: true },
];

const modifierColumns: Column<AdminModifier>[] = [
  { label: 'Nom', value: (modifier) => modifier.name },
  { label: 'Description', value: (modifier) => modifier.description },
  { label: 'Joueurs min.', value: (modifier) => modifier.minPlayers, align: 'right', filterable: true },
  { label: 'Statut', value: (modifier) => modifier.status, filterable: true },
  { label: 'Commentaire', value: (modifier) => modifier.comment },
  { label: 'Créé le', value: (modifier) => formatDate(modifier.createdAt), nowrap: true },
];

const tabs = ['cards', 'modifiers'] as const;
const tabLabels = { cards: 'Cartes', modifiers: 'Modificateurs' };

export function AdminPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('cards');
  const cards = useRows<AdminCard>('/api/cards');
  const modifiers = useRows<AdminModifier>('/api/modifiers');

  return (
    <main className="stack gap-4 p-6">
      <header className="row items-center gap-6">
        <h1 className="font-serif text-2xl">Epsilon · admin</h1>

        <nav className="row gap-1">
          {tabs.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTab(name)}
              className={clsx('cursor-pointer rounded px-3 py-1 text-sm', tab === name ? 'bg-accent text-paper' : 'text-muted')}
            >
              {tabLabels[name]}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'cards' ? (
        <Rows state={cards}>{(rows) => <DataTable rows={rows} columns={cardColumns} rowKey={(card) => card.id} />}</Rows>
      ) : (
        <Rows state={modifiers}>
          {(rows) => <DataTable rows={rows} columns={modifierColumns} rowKey={(modifier) => modifier.id} />}
        </Rows>
      )}
    </main>
  );
}

type RowsState<Row> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; rows: Row[] };

function Rows<Row>({ state, children }: { state: RowsState<Row>; children: (rows: Row[]) => React.ReactNode }) {
  if (state.status === 'loading') {
    return <p className="text-muted">Chargement…</p>;
  }

  if (state.status === 'error') {
    return <p className="text-accent">{state.message}</p>;
  }

  return children(state.rows);
}

function useRows<Row>(url: string): RowsState<Row> {
  const [state, setState] = useState<RowsState<Row>>({ status: 'loading' });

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

  return state;
}
