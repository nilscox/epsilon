import { STATUSES } from '../database/schema.ts';
import type { Save } from './use-rows.ts';

type Reviewable = { id: string; status: (typeof STATUSES)[number]; comment: string | null };

// The select sits in a clickable row: using it must not expand the row.
export function StatusSelect<Row extends Reviewable>({ row, save }: { row: Row; save: Save<Row> }) {
  return (
    <select
      value={row.status}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => {
        save(row, { status: event.target.value } as Partial<Row>).catch((error: unknown) => alert(String(error)));
      }}
      className="rounded border bg-card px-1 py-0.5"
      aria-label="Statut"
    >
      {STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

// Flags the drafts that carry a comment (a verification report, a note): once reviewed, the card has nothing left to say.
export function NoteDot({ item }: { item: { status: string; comment: string | null } }) {
  if (item.status !== 'draft' || !item.comment) {
    return null;
  }

  return (
    <span role="img" aria-label="Commentaire" title="Commentaire" className="mr-2.5 text-accent">
      ●
    </span>
  );
}
