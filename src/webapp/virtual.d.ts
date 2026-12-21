declare module 'virtual:game-data' {
  export const cards: import('./game-data.ts').GameCard[];
  export const modifiers: import('./game-data.ts').GameModifier[];
  export const rules: string;
}
