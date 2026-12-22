import { clsx } from 'clsx';
import { useState } from 'react';
import { modifiers } from 'virtual:game-data';

import { selectModifier, useActiveModifier } from './modifier-store.ts';

export function ModifiersPage() {
  const active = useActiveModifier();
  const [query, setQuery] = useState('');

  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const results = modifiers.filter((modifier) => {
    const text = normalize(`${modifier.name} ${modifier.description}`);

    return terms.every((term) => text.includes(term));
  });

  return (
    <div className="stack gap-6">
      <div className="row gap-3">
        <button
          type="button"
          onClick={selectRandomModifier}
          className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper active:opacity-80"
        >
          Tirer au hasard
        </button>

        {active && (
          <button type="button" onClick={() => selectModifier(null)} className="px-2 py-2 text-sm text-muted underline">
            Retirer
          </button>
        )}
      </div>

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Rechercher un modificateur"
        aria-label="Rechercher un modificateur"
        className="rounded-lg border bg-card px-4 py-2.5 text-sm outline-none focus:border-accent"
      />

      <ul className="stack divide-y rounded-lg border bg-card empty:hidden">
        {results.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => selectModifier(item.id)}
              aria-pressed={item.id === active?.id}
              className="stack w-full gap-1 px-4 py-3 text-left"
            >
              <span className={clsx('text-sm', item.id === active?.id ? 'font-semibold text-accent' : 'font-medium')}>
                {item.name}
              </span>
              <span className="text-xs leading-snug text-muted">{item.description}</span>
              <MinPlayers minPlayers={item.minPlayers} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MinPlayers({ minPlayers }: { minPlayers: number }) {
  return minPlayers > 2 && <span className="text-xs font-medium text-accent">{minPlayers} joueurs et plus</span>;
}

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function selectRandomModifier() {
  const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];

  selectModifier(modifier?.id ?? null);
}
