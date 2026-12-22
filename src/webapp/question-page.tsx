import { type ReactNode, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { cards } from 'virtual:game-data';

import { boundUnit, formatNumber, formatValue, glueFrenchPunctuation } from '../typography.ts';
import type { GameCard } from './game-data.ts';
import { rememberQuestion } from './last-question-store.ts';

export function QuestionPage() {
  const { id } = useParams();

  const card = cards.find((card) => card.id === id);

  if (!card) {
    return <p className="font-serif text-xl">Cette question n’existe pas.</p>;
  }

  // Keyed by id so that the revealed state is reset when changing question.
  return <Question key={id} card={card} />;
}

function Question({ card }: { card: GameCard }) {
  useEffect(() => rememberQuestion(card.id), [card.id]);

  return (
    <div className="stack gap-8">
      <header className="stack gap-3">
        <p className="text-xs font-semibold tracking-widest text-accent uppercase">Question {card.number}</p>
        <h1 className="font-serif text-3xl leading-tight font-medium">{glueFrenchPunctuation(card.question)}</h1>
        {card.unit !== '' && <p className="text-sm text-muted">Réponse en {card.unit}</p>}
      </header>

      <Panel label="Indice">
        <p className="font-serif text-lg leading-relaxed">{glueFrenchPunctuation(card.hint)}</p>
      </Panel>

      <section className="stack gap-3">
        <h2 className="text-sm font-medium">Bornes</h2>
        <div className="grid grid-cols-2 gap-3">
          <Bound label="Étroite" value={card.bounds.narrow} unit={boundUnit(card, card.bounds.narrow)} />
          <Bound label="Moyenne" value={card.bounds.medium} unit={boundUnit(card, card.bounds.medium)} />
        </div>
      </section>

      <Panel label="Valeur réelle">
        <div className="stack gap-6">
          <p className="font-serif text-4xl tabular-nums">
            {formatValue(card)} <span className="text-xl text-muted">{card.unit}</span>
          </p>

          <Detail title="Borne large">
            <p className="font-serif text-lg tabular-nums">
              ± {formatNumber(card.bounds.wide)} {boundUnit(card, card.bounds.wide)}
            </p>
          </Detail>

          <Detail title="Anecdote">
            <p className="leading-relaxed">{glueFrenchPunctuation(card.anecdote)}</p>
          </Detail>

          <Detail title="Incertitude">
            <p className="text-sm leading-relaxed text-muted">{glueFrenchPunctuation(card.uncertainty)}</p>
          </Detail>

          {card.sources.length > 0 && (
            <Detail title="Sources">
              <ul className="stack gap-1 text-sm">
                {card.sources.map((source) => (
                  <li key={source} className="truncate">
                    <a href={source} target="_blank" rel="noreferrer" className="text-accent underline">
                      {source.replace(/^https?:\/\/(www\.)?/, '')}
                    </a>
                  </li>
                ))}
              </ul>
            </Detail>
          )}
        </div>
      </Panel>
    </div>
  );
}

function Panel({ label, children }: { label: string; children: ReactNode }) {
  const [shown, setShown] = useState(false);

  return (
    <section className="rounded-lg border bg-card">
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-expanded={shown}
        className="row w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm font-medium active:bg-paper"
      >
        {label}
        <span className="text-muted">{shown ? 'Masquer' : 'Afficher'}</span>
      </button>

      {shown && <div className="border-t p-5">{children}</div>}
    </section>
  );
}

function Bound({ label, value, unit }: { label: string; value: number; unit: string }) {
  const [shown, setShown] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setShown((value) => !value)}
      aria-pressed={shown}
      className="stack gap-1 rounded-lg border bg-card px-3 py-3 text-left active:bg-paper"
    >
      <span className="text-xs text-muted">{label}</span>
      <span className="font-serif text-lg tabular-nums">{shown ? `± ${formatNumber(value)} ${unit}` : '•••'}</span>
    </button>
  );
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="stack gap-1">
      <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">{title}</h3>
      {children}
    </div>
  );
}
