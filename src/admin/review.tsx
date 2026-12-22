import { useState } from 'react';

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

// An empty comment is stored as null, like a row that never had one.
export function CommentEditor<Row extends Reviewable>({ row, save }: { row: Row; save: Save<Row> }) {
  const [comment, setComment] = useState(row.comment ?? '');
  const changed = comment !== (row.comment ?? '');

  return (
    <div className="stack items-start gap-2">
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        rows={Math.max(3, comment.split('\n').length)}
        className="w-full rounded border bg-card px-2 py-1"
      />
      <button
        type="button"
        disabled={!changed}
        onClick={() => {
          save(row, { comment: comment.trim() || null } as Partial<Row>).catch((error: unknown) => alert(String(error)));
        }}
        className="cursor-pointer rounded border bg-card px-2 py-1 text-sm disabled:cursor-default disabled:opacity-50"
      >
        Enregistrer
      </button>
    </div>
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
