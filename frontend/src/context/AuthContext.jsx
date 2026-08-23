import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/resources';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { needsSetup } = await authApi.setupStatus();
      setNeedsSetup(needsSetup);
      if (!needsSetup) {
        const { user } = await authApi.me();
        setUser(user);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password) => {
    const { user } = await authApi.login({ email, password });
    setUser(user);
    return user;
  };

  const completeSetup = async (payload) => {
    const { user } = await authApi.setup(payload);
    setUser(user);
    setNeedsSetup(false);
    return user;
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, needsSetup, login, logout, completeSetup, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
