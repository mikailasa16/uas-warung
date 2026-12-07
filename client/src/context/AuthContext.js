import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dataService } from '../services/dataService';
import { kv, tokenStorage } from '../services/storage';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('api');
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    await tokenStorage.clear();
    await kv.remove('session');
    setUser(null);
  }, []);

  // Pulihkan sesi saat aplikasi dibuka kembali
  useEffect(() => {
    dataService.onUnauthorized(() => {
      logout();
    });
    (async () => {
      const s = await kv.get('session');
      const token = await tokenStorage.get();
      if (s?.user) {
        if (s.mode === 'api' && token) {
          setMode('api');
          setUser(s.user);
        } else if (s.mode === 'mock') {
          await kv.remove('session');
          await tokenStorage.clear();
        }
      }
      await kv.remove('mockdb_v1');
      setReady(true);
    })();
  }, [logout]);

  const login = async (username, password) => {
    const r = await dataService.login(username.trim(), password);
    await tokenStorage.set(r.token);
    await kv.set('session', { mode: r.mode, user: r.user });
    setMode(r.mode);
    setUser(r.user);
    return r;
  };

  return <AuthCtx.Provider value={{ user, mode, ready, login, logout }}>{children}</AuthCtx.Provider>;
}
