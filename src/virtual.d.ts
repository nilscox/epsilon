declare module 'virtual:game-data' {
  export const cards: import('../shared/schema.ts').Card[];
  export const modifiers: import('../shared/schema.ts').Modifier[];
  export const rules: string;
}
