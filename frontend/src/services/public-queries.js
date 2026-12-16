import { useQuery } from '@tanstack/react-query';
import { apiRequest } from './api.js';

const REFRESH_INTERVAL_MS = 60_000;

/**
 * Mengambil progres pesanan untuk halaman pelanggan (tanpa login).
 */
export const usePublicOverview = () =>
  useQuery({
    queryKey: ['public-overview'],
    queryFn: async () => (await apiRequest('/public/overview')).data,
    refetchInterval: REFRESH_INTERVAL_MS,
  });
