import { clsx } from 'clsx';
import { useCallback, useEffect, useState } from 'react';
import { NavLink } from 'react-router';

import { STATUSES } from '../database/schema.ts';
import type { AdminCard, AdminModifier } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const formatDate = (iso: string) => dateFormat.format(new Date(iso));

const formatBounds = (card: AdminCard) => `${card.narrowBound} / ${card.mediumBound} / ${card.wideBound}`;

const formatGuessRange = (card: AdminCard) => `${card.guessLow} – ${card.guessHigh}`;

const cardColumns = (save: Save<AdminCard>): Column<AdminCard>[] => [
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
  { label: 'Bornes', value: (card) => formatBounds(card), secret: true, nowrap: true },
  { label: 'Statut', value: (card) => card.status, render: (card) => <StatusSelect row={card} save={save} /> },
  { label: 'Modèle', value: (card) => card.model, nowrap: true },
  { label: 'Créée le', value: (card) => formatDate(card.createdAt), nowrap: true },
];

const cardFilters: Filter<AdminCard>[] = [
  { label: 'Domaine', param: 'domain', value: (card) => card.domain },
  { label: 'Type', param: 'kind', value: (card) => card.kind },
  { label: 'Familiarité', param: 'familiarity', value: (card) => card.familiarity },
  { label: 'Statut', param: 'status', value: (card) => card.status },
  { label: 'Modèle', param: 'model', value: (card) => card.model },
  { label: 'Prompt', param: 'prompt', value: (card) => card.promptHash },
];

const cardDetails = (save: Save<AdminCard>): Detail<AdminCard>[] => [
  { label: 'Indice', value: (card) => card.hint },
  { label: 'Anecdote', value: (card) => card.anecdote, secret: true },
  { label: 'Incertitude', value: (card) => card.uncertainty, secret: true },
  { label: 'Sources', value: (card) => <Sources sources={card.sources} /> },
  { label: 'Estimation des joueurs', value: (card) => formatGuessRange(card), secret: true },
  { label: 'Preuve', value: (card) => card.evidence, secret: true },
  { label: 'Raisonnement', value: (card) => card.reasoning, secret: true },
  { label: 'Commentaire', value: (card) => <CommentEditor row={card} save={save} /> },
  { label: 'Domaine', value: (card) => card.domain },
  { label: 'Type', value: (card) => card.kind },
  { label: 'Familiarité', value: (card) => card.familiarity },
  { label: 'Prompt', value: (card) => card.promptHash },
  { label: 'Modifiée le', value: (card) => formatDate(card.updatedAt) },
  { label: 'Identifiant', value: (card) => card.id },
];

const modifierColumns = (save: Save<AdminModifier>): Column<AdminModifier>[] => [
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

const modifierFilters: Filter<AdminModifier>[] = [
  { label: 'Joueurs min.', param: 'minPlayers', value: (modifier) => modifier.minPlayers },
  { label: 'Statut', param: 'status', value: (modifier) => modifier.status },
];

const modifierDetails = (save: Save<AdminModifier>): Detail<AdminModifier>[] => [
  { label: 'Commentaire', value: (modifier) => <CommentEditor row={modifier} save={save} /> },
  { label: 'Modifié le', value: (modifier) => formatDate(modifier.updatedAt) },
  { label: 'Identifiant', value: (modifier) => modifier.id },
];

const tabs = ['cards', 'modifiers'] as const;
const tabLabels = { cards: 'Cartes', modifiers: 'Modificateurs' };

export type Tab = (typeof tabs)[number];

export function AdminPage({ tab }: { tab: Tab }) {
  const cards = useRows<AdminCard>('/api/cards');
  const modifiers = useRows<AdminModifier>('/api/modifiers');

  return (
    <main className="stack gap-4 p-6">
      <header className="row items-center gap-6">
        <h1 className="font-serif text-2xl">Epsilon · admin</h1>

        <nav className="row gap-1">
          {tabs.map((name) => (
            <NavLink
              key={name}
              to={`/${name}`}
              className={({ isActive }) => clsx('rounded px-3 py-1 text-sm', isActive ? 'bg-accent text-paper' : 'text-muted')}
            >
              {tabLabels[name]}
            </NavLink>
          ))}
        </nav>
      </header>

      {tab === 'cards' ? (
        <Rows state={cards.state}>
          {(rows) => (
            <DataTable
              rows={rows}
              rowKey={(card) => card.id}
              columns={cardColumns(cards.save)}
              filters={cardFilters}
              details={cardDetails(cards.save)}
            />
          )}
        </Rows>
      ) : (
        <Rows state={modifiers.state}>
          {(rows) => (
            <DataTable
              rows={rows}
              rowKey={(modifier) => modifier.id}
              columns={modifierColumns(modifiers.save)}
              filters={modifierFilters}
              details={modifierDetails(modifiers.save)}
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

type Reviewable = { id: string; status: (typeof STATUSES)[number]; comment: string | null };

// Sends the changed fields to the admin API and puts the returned row in place of the old one.
type Save<Row> = (row: Row, fields: Partial<Row>) => Promise<void>;

function useRows<Row extends { id: string }>(url: string): { state: RowsState<Row>; save: Save<Row> } {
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

// The select sits in a clickable row: using it must not expand the row.
function StatusSelect<Row extends Reviewable>({ row, save }: { row: Row; save: Save<Row> }) {
  return (
    <select
      value={row.status}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => {
        save(row, { status: event.target.value } as Partial<Row>).catch((error: unknown) => alert(String(error)));
      }}
      className="rounded border bg-card px-1 py-0.5"
      aria-label="Statut"
    >
      {STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

// An empty comment is stored as null, like a row that never had one.
function CommentEditor<Row extends Reviewable>({ row, save }: { row: Row; save: Save<Row> }) {
  const [comment, setComment] = useState(row.comment ?? '');
  const changed = comment !== (row.comment ?? '');

  return (
    <div className="stack items-start gap-2">
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        rows={Math.max(3, comment.split('\n').length)}
        className="w-full rounded border bg-card px-2 py-1"
      />
      <button
        type="button"
        disabled={!changed}
        onClick={() => {
          save(row, { comment: comment.trim() || null } as Partial<Row>).catch((error: unknown) => alert(String(error)));
        }}
        className="cursor-pointer rounded border bg-card px-2 py-1 text-sm disabled:cursor-default disabled:opacity-50"
      >
        Enregistrer
      </button>
    </div>
  );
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
