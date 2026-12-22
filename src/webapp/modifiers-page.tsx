import { clsx } from 'clsx';
import { useState } from 'react';

import {
  availableModifiers,
  drawModifier,
  type Players,
  selectPlayers,
  toggleModifier,
  useActiveModifiers,
  usePlayers,
} from './modifier-store.ts';

const PLAYER_OPTIONS: { players: Players; label: string }[] = [
  { players: 2, label: '2 joueurs' },
  { players: 3, label: '3 et +' },
];

export function ModifiersPage() {
  const active = useActiveModifiers();
  const players = usePlayers();
  const [query, setQuery] = useState('');

  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const results = availableModifiers(players).filter((modifier) => {
    const text = normalize(`${modifier.name} ${modifier.description}`);

    return terms.every((term) => text.includes(term));
  });

  return (
    <div className="stack gap-6">
      <div className="row items-center justify-between gap-3">
        <div className="row gap-1 rounded-full border bg-card p-1">
          {PLAYER_OPTIONS.map((option) => (
            <button
              key={option.players}
              type="button"
              onClick={() => selectPlayers(option.players)}
              aria-pressed={option.players === players}
              className={clsx(
                'rounded-full px-4 py-1.5 text-sm',
                option.players === players ? 'bg-ink font-medium text-paper' : 'text-muted',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={drawModifier}
          className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper active:opacity-80"
        >
          Tirer au hasard
        </button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Rechercher"
        aria-label="Rechercher un modificateur"
        className="rounded-lg border bg-card px-4 py-2.5 text-sm outline-none focus:border-accent"
      />

      {results.length === 0 ? (
        <p className="text-center text-muted">Aucun résultat</p>
      ) : (
        <ul className="stack divide-y rounded-lg border bg-card empty:hidden">
          {results.map((item) => {
            const selected = active.some((modifier) => modifier.id === item.id);

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleModifier(item.id)}
                  aria-pressed={selected}
                  className="stack w-full gap-1 px-4 py-3 text-left"
                >
                  <span className={clsx('text-sm', selected ? 'font-semibold text-accent' : 'font-medium')}>{item.name}</span>
                  <span className="text-xs leading-snug text-muted">{item.description}</span>
                  <MinPlayers minPlayers={item.minPlayers} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MinPlayers({ minPlayers }: { minPlayers: number }) {
  return minPlayers > 2 && <span className="text-xs font-medium text-accent">{minPlayers} joueurs et plus</span>;
}

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
