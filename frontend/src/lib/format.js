const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const moneyFormat = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** Tanggal bisnis "YYYY-MM-DD" ditampilkan tanpa konversi zona waktu. */
export const formatDate = (value) => (value ? dateFormat.format(new Date(`${value.slice(0, 10)}T00:00:00Z`)) : '—');
export const formatDateTime = (value) => (value ? timeFormat.format(new Date(value)) : '—');
export const formatMoney = (value) => moneyFormat.format(Number(value ?? 0));

export function todayString() {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDimensions(item) {
  const values = [item.length_cm, item.width_cm, item.height_cm];
  if (values.every((value) => value === null || value === undefined)) return null;
  return `${values.map((value) => (value === null || value === undefined ? '–' : Number(value))).join(' × ')} cm`;
}

export const matches = (search, ...values) =>
  values.join(' ').toLowerCase().includes(search.trim().toLowerCase());
