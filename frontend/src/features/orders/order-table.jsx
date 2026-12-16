import { Link } from 'react-router';
import { DataList } from '@/components/ui/data-list.jsx';
import { OrderStatusBadge } from '@/components/ui/badge.jsx';
import { formatDate } from '@/lib/format.js';

const columns = [
  { header: 'Kode pesanan', cell: (row) => <Link className="break-all font-semibold text-primary underline" to={`/admin/orders/${row.id}`}>{row.order_code}</Link> },
  { header: 'Pelanggan', cell: (row) => row.customer_name },
  { header: 'Tanggal', cell: (row) => formatDate(row.order_date) },
  { header: 'Target kirim', cell: (row) => formatDate(row.target_delivery_date) },
  { header: 'Produk', cell: (row) => row.item_count },
  { header: 'Status', cell: (row) => <OrderStatusBadge order={row} /> },
];

export const OrderTable = ({ rows }) => <DataList columns={columns} rows={rows} />;
