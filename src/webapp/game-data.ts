// Read model of the public webapp: what players see, without review nor provenance data.
export type GameCard = {
  id: string;
  number: number;
  question: string;
  value: number;
  unit: string;
  kind: string;
  hint: string;
  bounds: { narrow: number; medium: number; wide: number };
  anecdote: string;
  uncertainty: string;
  sources: string[];
};

export type GameModifier = {
  id: string;
  name: string;
  description: string;
  minPlayers: number;
};
