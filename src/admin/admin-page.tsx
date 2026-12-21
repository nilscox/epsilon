import { clsx } from 'clsx';
import { useEffect, useState } from 'react';

import type { AdminCard, AdminModifier } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const formatDate = (iso: string) => dateFormat.format(new Date(iso));

const formatBounds = (card: AdminCard) => `${card.narrowBound} / ${card.mediumBound} / ${card.wideBound}`;

const formatGuessRange = (card: AdminCard) =>
  card.guessLow === null || card.guessHigh === null ? null : `${card.guessLow} – ${card.guessHigh}`;

const cardColumns: Column<AdminCard>[] = [
  { label: 'N°', value: (card) => card.number, align: 'right' },
  {
    label: 'Question',
    value: (card) => card.question,
    render: (card) => (
      <>
        <NoteDot item={card} />
        {card.question}
      </>
    ),
  },
  { label: 'Valeur', value: (card) => card.value, align: 'right', secret: true },
  { label: 'Unité', value: (card) => card.unit, nowrap: true },
  { label: 'Statut', value: (card) => card.status },
  { label: 'Modèle', value: (card) => card.model, nowrap: true },
  { label: 'Créée le', value: (card) => formatDate(card.createdAt), nowrap: true },
];

const cardFilters: Filter<AdminCard>[] = [
  { label: 'Domaine', value: (card) => card.domain },
  { label: 'Type', value: (card) => card.kind },
  { label: 'Familiarité', value: (card) => card.familiarity },
  { label: 'Statut', value: (card) => card.status },
  { label: 'Modèle', value: (card) => card.model },
  { label: 'Prompt', value: (card) => card.promptHash },
];

const cardDetails: Detail<AdminCard>[] = [
  { label: 'Indice', value: (card) => card.hint },
  { label: 'Anecdote', value: (card) => card.anecdote, secret: true },
  { label: 'Incertitude', value: (card) => card.uncertainty, secret: true },
  { label: 'Sources', value: (card) => <Sources sources={card.sources} /> },
  { label: 'Bornes', value: (card) => formatBounds(card), secret: true },
  { label: 'Estimation des joueurs', value: (card) => formatGuessRange(card), secret: true },
  { label: 'Preuve', value: (card) => card.evidence, secret: true },
  { label: 'Raisonnement', value: (card) => card.reasoning, secret: true },
  { label: 'Commentaire', value: (card) => card.comment },
  { label: 'Domaine', value: (card) => card.domain },
  { label: 'Type', value: (card) => card.kind },
  { label: 'Familiarité', value: (card) => card.familiarity },
  { label: 'Prompt', value: (card) => card.promptHash },
  { label: 'Modifiée le', value: (card) => formatDate(card.updatedAt) },
  { label: 'Identifiant', value: (card) => card.id },
];

const modifierColumns: Column<AdminModifier>[] = [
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
  { label: 'Statut', value: (modifier) => modifier.status },
  { label: 'Créé le', value: (modifier) => formatDate(modifier.createdAt), nowrap: true },
];

const modifierFilters: Filter<AdminModifier>[] = [
  { label: 'Joueurs min.', value: (modifier) => modifier.minPlayers },
  { label: 'Statut', value: (modifier) => modifier.status },
];

const modifierDetails: Detail<AdminModifier>[] = [
  { label: 'Commentaire', value: (modifier) => modifier.comment },
  { label: 'Modifié le', value: (modifier) => formatDate(modifier.updatedAt) },
  { label: 'Identifiant', value: (modifier) => modifier.id },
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
        <Rows state={cards}>
          {(rows) => (
            <DataTable rows={rows} rowKey={(card) => card.id} columns={cardColumns} filters={cardFilters} details={cardDetails} />
          )}
        </Rows>
      ) : (
        <Rows state={modifiers}>
          {(rows) => (
            <DataTable
              rows={rows}
              rowKey={(modifier) => modifier.id}
              columns={modifierColumns}
              filters={modifierFilters}
              details={modifierDetails}
            />
          )}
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

// A source invented by the model may not be a URL: show it as it is rather than hiding the card.
function Sources({ sources }: { sources: string[] }) {
  return (
    <ul>
      {sources.map((source) => (
        <li key={source}>
          {URL.canParse(source) ? (
            <a href={source} target="_blank" rel="noreferrer" className="text-accent underline">
              {source}
            </a>
          ) : (
            source
          )}
        </li>
      ))}
    </ul>
  );
}

// Flags the drafts that carry a comment (a verification report, a note): once reviewed, the card has nothing left to say.
function NoteDot({ item }: { item: { status: string; comment: string | null } }) {
  if (item.status !== 'draft' || !item.comment) {
    return null;
  }

  return (
    <span role="img" aria-label="Commentaire" title="Commentaire" className="mr-2.5 text-accent">
      ●
    </span>
  );
}
