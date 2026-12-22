import { useSyncExternalStore } from 'react';
import { modifiers } from 'virtual:game-data';

export type Players = 2 | 3;

const modifiersKey = 'epsilon:modifiers';
const playersKey = 'epsilon:players';
const eventName = 'epsilon:modifier-change';

export function toggleModifier(id: string) {
  const ids = readIds();

  writeIds(ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id]);
}

// Adds one random modifier among those that are allowed for the number of players and not active yet.
export function drawModifier() {
  const ids = readIds();
  const candidates = availableModifiers(readPlayers()).filter((modifier) => !ids.includes(modifier.id));
  const modifier = candidates[Math.floor(Math.random() * candidates.length)];

  if (modifier) {
    writeIds([...ids, modifier.id]);
  }
}

export function selectPlayers(players: Players) {
  sessionStorage.setItem(playersKey, String(players));
  window.dispatchEvent(new Event(eventName));
}

export function availableModifiers(players: Players) {
  return modifiers.filter((modifier) => modifier.minPlayers <= players);
}

export function useActiveModifiers() {
  const stored = useSyncExternalStore(subscribe, () => sessionStorage.getItem(modifiersKey));
  const ids = parseIds(stored);

  return ids.flatMap((id) => modifiers.filter((modifier) => modifier.id === id));
}

export function usePlayers(): Players {
  const stored = useSyncExternalStore(subscribe, () => sessionStorage.getItem(playersKey));

  return parsePlayers(stored);
}

function readIds() {
  return parseIds(sessionStorage.getItem(modifiersKey));
}

function parseIds(stored: string | null): string[] {
  return stored === null ? [] : (JSON.parse(stored) as string[]);
}

function writeIds(ids: string[]) {
  sessionStorage.setItem(modifiersKey, JSON.stringify(ids));
  window.dispatchEvent(new Event(eventName));
}

function readPlayers() {
  return parsePlayers(sessionStorage.getItem(playersKey));
}

function parsePlayers(stored: string | null): Players {
  return stored === '2' ? 2 : 3;
}

function subscribe(onChange: () => void) {
  window.addEventListener(eventName, onChange);

  return () => window.removeEventListener(eventName, onChange);
}
