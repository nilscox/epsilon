import { Link } from 'react-router';
import { cards } from 'virtual:game-data';

import { glueFrenchPunctuation } from '../shared/typography.ts';

export function QuestionsPage() {
  return (
    <ol className="stack divide-y rounded-lg border bg-card">
      {cards.map((card, index) => (
        <li key={card.id}>
          <Link to={`/questions/${card.id}`} className="row items-baseline gap-4 px-4 py-4 active:bg-paper">
            <span className="w-6 shrink-0 text-right font-serif text-muted tabular-nums">{index + 1}</span>
            <span className="font-serif text-lg leading-snug">{glueFrenchPunctuation(card.question)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
