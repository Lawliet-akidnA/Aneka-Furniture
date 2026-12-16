import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getCurrentAdmin, loginAdmin, logoutAdmin } from '@/services/api.js';
import { AUTH_EXPIRED_EVENT, queryClient } from '@/app/query-client.js';

const AuthContext = createContext(null);

// status: loading | ready | error. Token sesi hanya ada di cookie HttpOnly.
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', admin: null, error: null });

  const bootstrap = useCallback(async () => {
    setState({ status: 'loading', admin: null, error: null });
    try {
      const response = await getCurrentAdmin();
      setState({ status: 'ready', admin: response.data.admin, error: null });
    } catch (error) {
      setState(error.status === 401
        ? { status: 'ready', admin: null, error: null }
        : { status: 'error', admin: null, error });
    }
  }, []);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  useEffect(() => {
    const expire = () => {
      queryClient.clear();
      setState({ status: 'ready', admin: null, error: null });
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expire);
  }, []);

  const login = async (credentials) => {
    const response = await loginAdmin(credentials);
    queryClient.clear();
    setState({ status: 'ready', admin: response.data.admin, error: null });
  };

  const logout = async () => {
    try {
      await logoutAdmin();
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    queryClient.clear();
    setState({ status: 'ready', admin: null, error: null });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, retry: bootstrap }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
