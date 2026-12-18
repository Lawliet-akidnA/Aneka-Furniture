import { useEffect } from 'react';

const STORE_NAME = 'Aneka Furniture';

/**
 * Mengatur judul tab browser untuk halaman yang sedang tampil.
 *
 * @param {string} [pageName] Nama halaman. Jika kosong, judul hanya nama toko.
 */
export function usePageTitle(pageName) {
  useEffect(() => {
    document.title = pageName ? `${pageName} - ${STORE_NAME}` : STORE_NAME;
  }, [pageName]);
}
