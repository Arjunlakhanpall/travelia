import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const STORAGE_KEY = 'travelia_auth';

export interface User {
  email: string;
  name: string;
}

interface AuthState {
  user: User | null;
  login: (email: string, password: string) => boolean;
  signUp: (name: string, email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function loadStored(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadStored);

  const login = useCallback((email: string, password: string) => {
    const accountsRaw = localStorage.getItem('travelia_accounts');
    if (!accountsRaw || !password) return false;
    try {
      const accounts = JSON.parse(accountsRaw) as Record<
        string,
        { password: string; name: string }
      >;
      const acc = accounts[email.trim().toLowerCase()];
      if (!acc || acc.password !== password) return false;
      const u = { email: email.trim().toLowerCase(), name: acc.name };
      setUser(u);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
      return true;
    } catch {
      return false;
    }
  }, []);

  const signUp = useCallback((name: string, email: string, password: string) => {
    if (!email.trim() || !password || password.length < 6) return false;
    const key = email.trim().toLowerCase();
    const accountsRaw = localStorage.getItem('travelia_accounts');
    const accounts: Record<string, { password: string; name: string }> =
      accountsRaw ? JSON.parse(accountsRaw) : {};
    if (accounts[key]) return false;
    accounts[key] = { password, name: name.trim() || 'Traveler' };
    localStorage.setItem('travelia_accounts', JSON.stringify(accounts));
    const u = { email: key, name: accounts[key].name };
    setUser(u);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    return true;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ user, login, signUp, logout }),
    [user, login, signUp, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
