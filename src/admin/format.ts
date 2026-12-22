import type { AdminCard } from './admin-types.ts';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export const formatBounds = (card: AdminCard) => `${card.narrowBound} / ${card.mediumBound} / ${card.wideBound}`;

export const formatGuessRange = (card: AdminCard) => `${card.guessLow} – ${card.guessHigh}`;
