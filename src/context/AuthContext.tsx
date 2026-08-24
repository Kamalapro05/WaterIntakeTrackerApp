import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "../types";
import * as api from "../api/server";
import { clearSession, loadSession, saveSession } from "../api/db";

interface AuthApi {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthApi>({
  user: null,
  token: null,
  isAdmin: false,
  initializing: true,
  login: async () => {
    throw new Error("AuthContext missing");
  },
  register: async () => {
    throw new Error("AuthContext missing");
  },
  logout: () => {},
});

export function useAuth(): AuthApi {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Restore session on first load; verify the token is still valid.
  useEffect(() => {
    let cancelled = false;
    const stored = loadSession();
    if (!stored) {
      setInitializing(false);
      return;
    }
    api
      .me(stored)
      .then((freshUser) => {
        if (cancelled) return;
        setUser(freshUser);
        setToken(stored);
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    saveSession(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.register(name, email, password);
    saveSession(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAdmin: user?.role === "admin",
      initializing,
      login,
      register,
      logout,
    }),
    [user, token, initializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
