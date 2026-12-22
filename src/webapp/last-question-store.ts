import { useSyncExternalStore } from 'react';
import { cards } from 'virtual:game-data';

const storageKey = 'epsilon:last-question';
const eventName = 'epsilon:last-question-change';

export function rememberQuestion(id: string | null) {
  if (id === null) {
    localStorage.removeItem(storageKey);
  } else {
    localStorage.setItem(storageKey, id);
  }

  window.dispatchEvent(new Event(eventName));
}

export function useLastQuestion() {
  const id = useSyncExternalStore(subscribe, () => localStorage.getItem(storageKey));

  return cards.find((card) => card.id === id) ?? null;
}

function subscribe(onChange: () => void) {
  window.addEventListener(eventName, onChange);

  return () => window.removeEventListener(eventName, onChange);
}
