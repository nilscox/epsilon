import { useSyncExternalStore } from 'react';
import { modifiers } from 'virtual:game-data';

const storageKey = 'epsilon:modifier';
const eventName = 'epsilon:modifier-change';

export function selectModifier(id: string | null) {
  if (id === null) {
    sessionStorage.removeItem(storageKey);
  } else {
    sessionStorage.setItem(storageKey, id);
  }

  window.dispatchEvent(new Event(eventName));
}

export function useActiveModifier() {
  const id = useSyncExternalStore(subscribe, () => sessionStorage.getItem(storageKey));
  const modifier = modifiers.find((item) => item.id === id);

  return modifier ?? null;
}

function subscribe(onChange: () => void) {
  window.addEventListener(eventName, onChange);

  return () => window.removeEventListener(eventName, onChange);
}
