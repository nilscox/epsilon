import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export type RowsState<Row> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; rows: Row[] };

// Sends the changed fields to the admin API and puts the returned row in place of the old one.
export type Save<Row> = (row: Row, fields: Partial<Row>) => Promise<void>;

export function useRows<Row extends { id: string }>(url: string): { state: RowsState<Row>; save: Save<Row> } {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [url],
    queryFn: async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`${url}: ${response.status} ${response.statusText}`);
      }

      return (await response.json()) as Row[];
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ row, fields }: { row: Row; fields: Partial<Row> }) => {
      const response = await fetch(`${url}/${row.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });

      if (!response.ok) {
        throw new Error(`${url}/${row.id}: ${response.status} ${await response.text()}`);
      }

      return (await response.json()) as Row;
    },
    onSuccess: (updated) =>
      queryClient.setQueryData<Row[]>([url], (rows) =>
        rows?.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
      ),
  });

  const save: Save<Row> = async (row, fields) => {
    await mutation.mutateAsync({ row, fields });
  };

  if (query.status === 'pending') {
    return { state: { status: 'loading' }, save };
  }

  if (query.status === 'error') {
    return { state: { status: 'error', message: String(query.error) }, save };
  }

  return { state: { status: 'ready', rows: query.data }, save };
}
