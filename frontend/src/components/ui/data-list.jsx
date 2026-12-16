// Tabel pada layar lebar, kartu pada layar sempit. Kolom pertama menjadi judul kartu.
export function DataList({ columns, rows, rowKey = (row) => row.id }) {
  const [first, ...rest] = columns;
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-muted text-xs text-muted">
            <tr>{columns.map((column) => <th key={column.header} scope="col" className="px-4 py-3 font-semibold">{column.header}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-border">
                {columns.map((column) => <td key={column.header} className="px-4 py-3 align-middle">{column.cell(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-2xl border border-border bg-surface p-4 text-sm">
            <div className="mb-2 break-words">{first.cell(row)}</div>
            <dl className="space-y-1.5">
              {rest.map((column) => (
                <div key={column.header} className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted">{column.header}</dt>
                  <dd className="min-w-0 break-words text-right">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
