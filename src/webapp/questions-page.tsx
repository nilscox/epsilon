import { Link } from 'react-router';
import { cards } from 'virtual:game-data';

import { glueFrenchPunctuation } from '../typography.ts';
import type { GameCard } from './game-data.ts';
import { rememberQuestion, useLastQuestion } from './last-question-store.ts';

export function QuestionsPage() {
  const last = useLastQuestion();

  return (
    <div className="stack gap-6">
      {last && (
        <div className="row items-start rounded-lg border bg-card">
          <Link to={`/questions/${last.id}`} className="stack flex-1 gap-1 px-4 py-4 active:bg-paper">
            <span className="text-xs font-semibold tracking-widest text-accent uppercase">Dernière question</span>
            <span className="font-serif text-lg leading-snug">{glueFrenchPunctuation(last.question)}</span>
          </Link>
          <button
            type="button"
            onClick={() => rememberQuestion(null)}
            aria-label="Oublier la dernière question"
            className="p-4 text-muted"
          >
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      <ol className="stack divide-y rounded-lg border bg-card">
        {cards.map((card) => (
          <li key={card.id}>
            <QuestionLink card={card} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function QuestionLink({ card }: { card: GameCard }) {
  return (
    <Link to={`/questions/${card.id}`} className="row items-baseline gap-4 px-4 py-4 active:bg-paper">
      <span className="w-6 shrink-0 text-right font-serif text-muted tabular-nums">{card.number}</span>
      <span className="font-serif text-lg leading-snug">{glueFrenchPunctuation(card.question)}</span>
    </Link>
  );
}
