import { useEffect } from 'react';

/**
 * Meminta mesin pencari (Google dan sejenisnya) tidak mengindeks halaman ini.
 *
 * Halaman tetap bisa dibuka siapa saja yang memiliki alamatnya; ini hanya
 * mencegahnya muncul di hasil pencarian. Penanda dilepas saat pengguna
 * berpindah ke halaman lain, sehingga halaman publik lain tetap terindeks.
 */
export function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta');

    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);

    return () => meta.remove();
  }, []);
}
