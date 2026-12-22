import { DOMAINS, FAMILIARITIES, KINDS, STATUSES } from '../database/schema.ts';
import type { AdminCard } from './admin-types.ts';
import { type Column, DataTable, type Detail, type Filter } from './data-table.tsx';
import { Field, FormButtons, NumberInput, Select, TextArea, TextInput } from './form.tsx';
import { formatBounds, formatDate, formatGuessRange } from './format.ts';
import { NoteDot, StatusSelect } from './review.tsx';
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

const details: Detail<AdminCard>[] = [
  { label: 'Indice', value: (card) => card.hint },
  { label: 'Anecdote', value: (card) => card.anecdote, secret: true },
  { label: 'Incertitude', value: (card) => card.uncertainty, secret: true },
  { label: 'Sources', value: (card) => <Sources sources={card.sources} /> },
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

export function CardsPage() {
  const { state, save } = useRows<AdminCard>('/api/cards');

  return (
    <Rows state={state}>
      {(rows) => (
        <DataTable
          rows={rows}
          rowKey={(card) => card.id}
          columns={columns(save)}
          filters={filters}
          details={details}
          editor={(card, close) => <CardEditor card={card} save={save} close={close} />}
        />
      )}
    </Rows>
  );
}

function CardEditor({ card, save, close }: { card: AdminCard; save: Save<AdminCard>; close: () => void }) {
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const text = (name: string) => (form.get(name) as string).trim();

    save(card, {
      question: text('question'),
      value: Number(text('value')),
      unit: text('unit'),
      kind: text('kind') as AdminCard['kind'],
      narrowBound: Number(text('narrowBound')),
      mediumBound: Number(text('mediumBound')),
      wideBound: Number(text('wideBound')),
      domain: text('domain') as AdminCard['domain'],
      familiarity: text('familiarity') as AdminCard['familiarity'],
      status: text('status') as AdminCard['status'],
      hint: text('hint'),
      anecdote: text('anecdote'),
      uncertainty: text('uncertainty'),
      sources: text('sources')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      comment: text('comment') || null,
    })
      .then(close)
      .catch((error: unknown) => alert(String(error)));
  };

  return (
    <form onSubmit={submit} className="stack max-w-4xl gap-3">
      <Field label="Question">
        <TextArea name="question" defaultValue={card.question} />
      </Field>

      <div className="grid grid-cols-3 gap-x-4 gap-y-3">
        <Field label="Valeur">
          <NumberInput name="value" defaultValue={card.value} />
        </Field>
        <Field label="Unité">
          <TextInput name="unit" defaultValue={card.unit} />
        </Field>
        <Field label="Type">
          <Select name="kind" defaultValue={card.kind} options={KINDS} />
        </Field>

        <Field label="Borne étroite">
          <NumberInput name="narrowBound" defaultValue={card.narrowBound} />
        </Field>
        <Field label="Borne moyenne">
          <NumberInput name="mediumBound" defaultValue={card.mediumBound} />
        </Field>
        <Field label="Borne large">
          <NumberInput name="wideBound" defaultValue={card.wideBound} />
        </Field>

        <Field label="Domaine">
          <Select name="domain" defaultValue={card.domain} options={DOMAINS} />
        </Field>
        <Field label="Familiarité">
          <Select name="familiarity" defaultValue={card.familiarity} options={FAMILIARITIES} />
        </Field>
        <Field label="Statut">
          <Select name="status" defaultValue={card.status} options={STATUSES} />
        </Field>
      </div>

      <Field label="Indice">
        <TextArea name="hint" defaultValue={card.hint} />
      </Field>
      <Field label="Anecdote">
        <TextArea name="anecdote" defaultValue={card.anecdote} />
      </Field>
      <Field label="Incertitude">
        <TextArea name="uncertainty" defaultValue={card.uncertainty} />
      </Field>
      <Field label="Sources (une par ligne)">
        <TextArea name="sources" defaultValue={card.sources.join('\n')} />
      </Field>
      <Field label="Commentaire">
        <TextArea name="comment" defaultValue={card.comment ?? ''} />
      </Field>

      <FormButtons onCancel={close} />
    </form>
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
