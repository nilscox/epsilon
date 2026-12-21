import type { cards, modifiers } from '../database/schema.ts';

// Rows as the admin API sends them: the dates went through JSON.
type Serialized<Row> = { [Key in keyof Row]: Row[Key] extends Date ? string : Row[Key] };

export type AdminCard = Serialized<typeof cards.$inferSelect>;
export type AdminModifier = Serialized<typeof modifiers.$inferSelect>;
