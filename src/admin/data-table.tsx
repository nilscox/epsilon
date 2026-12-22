import { clsx } from 'clsx';
import { type ReactNode, useState } from 'react';
import { useSearchParams } from 'react-router';

type Cell = string | number | null;

export type Column<Row> = {
  label: string;
  value: (row: Row) => Cell;
  // What the cell shows, when it is more than the value (the value still serves the search and the sort).
  render?: (row: Row) => ReactNode;
  align?: 'right';
  nowrap?: boolean;
  // Shown as dots until revealed, one cell at a time or all at once.
  secret?: boolean;
};

// A select listing the values found in the rows, kept in the URL under `param`.
export type Filter<Row> = { label: string; param: string; value: (row: Row) => Cell };

// A field of the expanded row.
export type Detail<Row> = { label: string; value: (row: Row) => ReactNode; secret?: boolean };

type Sort = { label: string; direction: 'asc' | 'desc' };

// A table with a text search, a select per filter, a sort per column, and rows that expand to their details.
export function DataTable<Row>({
  rows,
  rowKey,
  columns,
  filters,
  details,
  editor,
}: {
  rows: Row[];
  rowKey: (row: Row) => string;
  columns: Column<Row>[];
  filters: Filter<Row>[];
  details: Detail<Row>[];
  // The form shown in place of the details once "Modifier" is pressed; it calls `close` when done.
  editor?: (row: Row, close: () => void) => ReactNode;
}) {
  const [search, setSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [sort, setSort] = useState<Sort>();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [editing, setEditing] = useState<ReadonlySet<string>>(new Set());
  const [revealAll, setRevealAll] = useState(false);
  // Secret cells revealed one by one, as "<row key>/<label>".
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());

  const visibleRows = rows
    .filter((row) => matchesSearch(row, columns, search) && matchesFilters(row, filters, searchParams))
    .sort(compareBy(columns, sort));

  const toggle = (set: ReadonlySet<string>, key: string) => {
    const next = new Set(set);

    if (!next.delete(key)) {
      next.add(key);
    }

    return next;
  };

  const select = (param: string, value: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);

        if (value) {
          next.set(param, value);
        } else {
          next.delete(param);
        }

        return next;
      },
      { replace: true },
    );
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

  const secret = (key: string, content: ReactNode) => {
    if (revealAll || revealed.has(key)) {
      return (
        <button type="button" onClick={(event) => revealOne(event, key)} className="cursor-pointer text-left">
          {content}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={(event) => revealOne(event, key)}
        aria-label="Afficher"
        className="cursor-pointer text-muted"
      >
        •••
      </button>
    );
  };

  // The cell sits in a clickable row: revealing it must not expand the row.
  const revealOne = (event: React.MouseEvent, key: string) => {
    event.stopPropagation();
    setRevealed(toggle(revealed, key));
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

        {filters.map((filter) => (
          <select
            key={filter.label}
            value={searchParams.get(filter.param) ?? ''}
            onChange={(event) => select(filter.param, event.target.value)}
            className="rounded border bg-card px-2 py-1 text-sm"
            aria-label={filter.label}
          >
            <option value="">{filter.label}</option>
            {distinctValues(rows, filter).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        ))}

        <button
          type="button"
          onClick={() => setRevealAll((value) => !value)}
          aria-pressed={revealAll}
          className="cursor-pointer rounded border bg-card px-2 py-1 text-sm"
        >
          {revealAll ? 'Masquer les valeurs' : 'Afficher les valeurs'}
        </button>

        <span className="ml-auto text-sm text-muted">
          {visibleRows.length} / {rows.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded border bg-card">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="w-8" />
              {columns.map((column) => (
                <th
                  key={column.label}
                  aria-sort={ariaSort(sort, column.label)}
                  className={clsx('px-3 py-2 font-medium whitespace-nowrap', column.align === 'right' && 'text-right')}
                >
                  <button type="button" onClick={() => toggleSort(column.label)} className="cursor-pointer">
                    {column.label}
                    <span className="ml-1 text-muted">
                      {sort?.label === column.label ? (sort.direction === 'asc' ? '↑' : '↓') : ''}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          {visibleRows.map((row) => {
            const key = rowKey(row);
            const isExpanded = expanded.has(key);
            const close = () => setEditing((current) => toggle(current, key));

            return (
              <tbody key={key} className="border-b last:border-b-0">
                <tr onClick={() => setExpanded(toggle(expanded, key))} className="cursor-pointer align-top hover:bg-paper">
                  <td className="py-2 pl-3 text-muted">
                    <button type="button" aria-expanded={isExpanded} aria-label="Détails" className="cursor-pointer">
                      {isExpanded ? '▾' : '▸'}
                    </button>
                  </td>

                  {columns.map((column) => (
                    <td
                      key={column.label}
                      className={clsx(
                        'px-3 py-2',
                        column.align === 'right' && 'text-right',
                        column.nowrap && 'whitespace-nowrap',
                      )}
                    >
                      {column.secret ? secret(`${key}/${column.label}`, display(column, row)) : display(column, row)}
                    </td>
                  ))}
                </tr>

                {isExpanded && (
                  <tr className="bg-paper">
                    <td />
                    <td colSpan={columns.length} className="px-3 py-3">
                      {editor && editing.has(key) ? (
                        editor(row, close)
                      ) : (
                        <div className="stack items-start gap-3">
                          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
                            {details.map((detail) => (
                              <div key={detail.label} className="col-span-2 grid grid-cols-subgrid">
                                <dt className="text-muted">{detail.label}</dt>
                                <dd className="whitespace-pre-line">
                                  {detail.secret ? secret(`${key}/${detail.label}`, detail.value(row)) : detail.value(row)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          {editor && (
                            <button
                              type="button"
                              onClick={close}
                              className="cursor-pointer rounded border bg-card px-2 py-1 text-sm"
                            >
                              Modifier
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}

const display = <Row,>(column: Column<Row>, row: Row) => (column.render ? column.render(row) : column.value(row));

function matchesSearch<Row>(row: Row, columns: Column<Row>[], search: string): boolean {
  const needle = search.trim().toLowerCase();

  return columns.some((column) =>
    String(column.value(row) ?? '')
      .toLowerCase()
      .includes(needle),
  );
}

function matchesFilters<Row>(row: Row, filters: Filter<Row>[], searchParams: URLSearchParams): boolean {
  return filters.every((filter) => {
    const wanted = searchParams.get(filter.param);

    return !wanted || String(filter.value(row) ?? '') === wanted;
  });
}

function distinctValues<Row>(rows: Row[], filter: Filter<Row>): string[] {
  return [...new Set(rows.map((row) => String(filter.value(row) ?? '')))].filter(Boolean).sort();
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
