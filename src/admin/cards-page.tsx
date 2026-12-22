import type { AdminCard } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';
import { formatBounds, formatDate, formatGuessRange } from './format.ts';
import { CommentEditor, NoteDot, StatusSelect } from './review.tsx';
import { Rows } from './rows.tsx';
import { type Save, useRows } from './use-rows.ts';

const columns = (save: Save<AdminCard>): Column<AdminCard>[] => [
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

const filters: Filter<AdminCard>[] = [
  { label: 'Domaine', param: 'domain', value: (card) => card.domain },
  { label: 'Type', param: 'kind', value: (card) => card.kind },
  { label: 'Familiarité', param: 'familiarity', value: (card) => card.familiarity },
  { label: 'Statut', param: 'status', value: (card) => card.status },
  { label: 'Modèle', param: 'model', value: (card) => card.model },
  { label: 'Prompt', param: 'prompt', value: (card) => card.promptHash },
];

const details = (save: Save<AdminCard>): Detail<AdminCard>[] => [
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

export function CardsPage() {
  const { state, save } = useRows<AdminCard>('/api/cards');

  return (
    <Rows state={state}>
      {(rows) => (
        <DataTable rows={rows} rowKey={(card) => card.id} columns={columns(save)} filters={filters} details={details(save)} />
      )}
    </Rows>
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
