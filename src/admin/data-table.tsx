import { clsx } from 'clsx';
import { useState } from 'react';

type Cell = string | number | null;

export type Column<Row> = {
  label: string;
  value: (row: Row) => Cell;
  // Adds a select listing the values found in the rows.
  filterable?: boolean;
  align?: 'right';
  // Shown as dots until the reveal toggle is on, and left out of the search and the sort meanwhile.
  secret?: boolean;
  nowrap?: boolean;
};

type Sort = { label: string; direction: 'asc' | 'desc' };

// A table with a text search over every column, a filter per filterable column and a sort per column.
export function DataTable<Row>({ rows, columns, rowKey }: { rows: Row[]; columns: Column<Row>[]; rowKey: (row: Row) => string }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<Sort>();
  const [revealed, setRevealed] = useState(false);
  // Rows whose secret cells were revealed one by one.
  const [revealedRows, setRevealedRows] = useState<ReadonlySet<string>>(new Set());

  const isHidden = (column: Column<Row>) => column.secret === true && !revealed;
  const searchable = columns.filter((column) => !isHidden(column));

  const visibleRows = rows
    .filter((row) => matchesSearch(row, searchable, search) && matchesFilters(row, columns, filters))
    .sort(compareBy(searchable, sort));

  const toggleRow = (key: string) => {
    const next = new Set(revealedRows);

    if (!next.delete(key)) {
      next.add(key);
    }

    setRevealedRows(next);
  };

  const toggleSort = (label: string) => {
    if (sort?.label !== label) {
      setSort({ label, direction: 'asc' });
    } else if (sort.direction === 'asc') {
      setSort({ label, direction: 'desc' });
    } else {
      setSort(undefined);
    }
  };

  return (
    <div className="stack gap-3">
      <div className="row flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher"
          className="w-64 rounded border bg-card px-2 py-1 text-sm"
        />

        {columns
          .filter((column) => column.filterable)
          .map((column) => (
            <select
              key={column.label}
              value={filters[column.label] ?? ''}
              onChange={(event) => setFilters({ ...filters, [column.label]: event.target.value })}
              className="rounded border bg-card px-2 py-1 text-sm"
              aria-label={column.label}
            >
              <option value="">{column.label}</option>
              {distinctValues(rows, column).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          ))}

        {columns.some((column) => column.secret) && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            className="cursor-pointer rounded border bg-card px-2 py-1 text-sm"
          >
            {revealed ? 'Masquer les valeurs' : 'Afficher les valeurs'}
          </button>
        )}

        <span className="ml-auto text-sm text-muted">
          {visibleRows.length} / {rows.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded border bg-card">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b">
              {columns.map((column) => (
                <th
                  key={column.label}
                  aria-sort={ariaSort(sort, column.label)}
                  className={clsx('px-3 py-2 font-medium whitespace-nowrap', column.align === 'right' && 'text-right')}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(column.label)}
                    disabled={isHidden(column)}
                    className="cursor-pointer disabled:cursor-default"
                  >
                    {column.label}
                    <span className="ml-1 text-muted">
                      {sort?.label === column.label ? (sort.direction === 'asc' ? '↑' : '↓') : ''}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visibleRows.map((row) => {
              const key = rowKey(row);

              return (
                <tr key={key} className="border-b align-top last:border-b-0">
                  {columns.map((column) => (
                    <td
                      key={column.label}
                      className={clsx(
                        'px-3 py-2',
                        column.align === 'right' && 'text-right',
                        column.nowrap && 'whitespace-nowrap',
                      )}
                    >
                      {isHidden(column) ? (
                        <button
                          type="button"
                          onClick={() => toggleRow(key)}
                          aria-label={`Afficher ${column.label}`}
                          className="cursor-pointer"
                        >
                          {revealedRows.has(key) ? column.value(row) : '•••'}
                        </button>
                      ) : (
                        column.value(row)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function matchesSearch<Row>(row: Row, columns: Column<Row>[], search: string): boolean {
  const needle = search.trim().toLowerCase();

  return columns.some((column) =>
    String(column.value(row) ?? '')
      .toLowerCase()
      .includes(needle),
  );
}

function matchesFilters<Row>(row: Row, columns: Column<Row>[], filters: Record<string, string>): boolean {
  return columns.every((column) => {
    const wanted = filters[column.label];

    return !wanted || String(column.value(row) ?? '') === wanted;
  });
}

function distinctValues<Row>(rows: Row[], column: Column<Row>): string[] {
  return [...new Set(rows.map((row) => String(column.value(row) ?? '')))].filter(Boolean).sort();
}

// Empty cells go last whatever the direction.
function compareBy<Row>(columns: Column<Row>[], sort: Sort | undefined): (a: Row, b: Row) => number {
  const column = columns.find((candidate) => candidate.label === sort?.label);

  if (!sort || !column) {
    return () => 0;
  }

  const sign = sort.direction === 'asc' ? 1 : -1;

  return (a, b) => {
    const left = column.value(a);
    const right = column.value(b);

    if (left === null || right === null) {
      return Number(left === null) - Number(right === null);
    }

    if (typeof left === 'number' && typeof right === 'number') {
      return sign * (left - right);
    }

    return sign * String(left).localeCompare(String(right), 'fr');
  };
}

function ariaSort(sort: Sort | undefined, label: string) {
  if (sort?.label !== label) {
    return 'none';
  }

  return sort.direction === 'asc' ? 'ascending' : 'descending';
}
