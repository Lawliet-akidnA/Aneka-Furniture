import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from './api.js';
import { useToast } from '@/components/feedback/toast.jsx';

const get = (path) => async () => (await apiRequest(path)).data;
export const json = (method, path, body) =>
  apiRequest(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: get('/dashboard/summary') });
export const useCustomers = () => useQuery({ queryKey: ['customers'], queryFn: get('/customers') });
export const useCustomer = (id) => useQuery({ queryKey: ['customers', id], queryFn: get(`/customers/${encodeURIComponent(id)}`) });
export const useOrders = () => useQuery({ queryKey: ['orders'], queryFn: get('/orders') });
export const useOrder = (id) => useQuery({ queryKey: ['orders', id], queryFn: get(`/orders/${encodeURIComponent(id)}`) });
/** Pilihan isian estimasi kompleksitas (daftar tetap dari backend). */
export const useComplexityOptions = () => useQuery({ queryKey: ['complexity-options'], queryFn: get('/complexity/options'), staleTime: Infinity });
export const useDeliveries = () => useQuery({ queryKey: ['deliveries'], queryFn: get('/deliveries') });

/**
 * Mutasi dengan notifikasi. Seluruh data dimuat ulang setelah sukses maupun
 * gagal, karena kegagalan sering berarti data di layar sudah usang.
 */
export function useAction(mutationFn, successMessage) {
  const client = useQueryClient();
  const notify = useToast();
  return useMutation({
    mutationFn,
    onSuccess: () => notify(successMessage),
    onError: (error) => notify(error.message, 'error'),
    onSettled: () => client.invalidateQueries(),
  });
}
