import { useState } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { useCustomers } from '@/services/queries.js';
import { PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/field.jsx';
import { DataList } from '@/components/ui/data-list.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { CustomerDialog } from './customer-dialog.jsx';
import { matches } from '@/lib/format.js';

export default function CustomersPage() {
  const query = useCustomers();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined = dialog tertutup

  const columns = [
    { header: 'Nama', cell: (row) => <Link className="font-semibold text-primary underline" to={`/admin/customers/${row.id}`}>{row.customer_name}</Link> },
    { header: 'Telepon', cell: (row) => <a href={`tel:${row.phone}`}>{row.phone}</a> },
    { header: 'Alamat', cell: (row) => row.address || '—' },
    { header: 'Aksi', cell: (row) => <Button variant="secondary" size="sm" onClick={() => setEditing(row)}>Ubah</Button> },
  ];

  return (
    <>
      <PageHeader title="Pelanggan" description="Data pelanggan Aneka Furniture." action={<Button onClick={() => setEditing(null)}><Plus size={18} /> Tambah pelanggan</Button>} />
      <Input type="search" aria-label="Cari pelanggan" placeholder="Cari nama, telepon, atau alamat" value={search} onChange={(event) => setSearch(event.target.value)} className="mb-4 max-w-md" />
      <QueryState queries={[query]}>
        {() => {
          const rows = query.data.filter((row) => matches(search, row.customer_name, row.phone, row.address ?? ''));
          if (!rows.length) return <EmptyState title={search ? 'Pelanggan tidak ditemukan' : 'Belum ada pelanggan'} description={search ? 'Coba kata kunci lain.' : 'Tambahkan pelanggan pertama.'} />;
          return <DataList columns={columns} rows={rows} />;
        }}
      </QueryState>
      {editing !== undefined && <CustomerDialog customer={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}
