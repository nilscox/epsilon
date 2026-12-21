declare module 'virtual:game-data' {
  export const cards: import('../cli/card-schema.ts').Card[];
  export const modifiers: import('../cli/card-schema.ts').Modifier[];
  export const rules: string;
}
