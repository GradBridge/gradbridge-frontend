import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Role, SessionUser } from '@/types';
import { authApi } from '@/services/api';
import { TOKEN_KEY, UNAUTHENTICATED_EVENT } from '@/services/api/http';
import { setMockSession } from '@/services/mock';
import { USE_MOCK } from '@/utils/constants';

const USER_KEY = 'gradbridge.user';

export interface AuthContextValue {
  user: SessionUser | null;
  /** `visitor` when nobody is logged in. */
  role: Role;
  isAuthenticated: boolean;
  /** Call with the user returned by `authApi.verifyOtp` (and the API token when REST mode is on). */
  login: (user: SessionUser, token?: string) => void;
  logout: () => Promise<void>;
  /** Refresh stored user data (e.g. company status after verification). */
  updateUser: (patch: Partial<SessionUser>) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function readStored(): SessionUser | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

/** Session lives in sessionStorage (cleared when the tab closes). The role always comes from the server/mock account. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<SessionUser | null>(() => {
    const stored = readStored();
    if (stored && USE_MOCK) setMockSession(stored.id); // restore the mock "token" before any query runs
    return stored;
  });

  const login = useCallback((u: SessionUser, token?: string) => {
    setUser(u);
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(u));
      // REST mode: verifyOtp already stored the real token. Mock mode: the user id is the "token".
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else if (USE_MOCK) sessionStorage.setItem(TOKEN_KEY, u.id);
    } catch {
      /* storage can be blocked; the in-memory session still works for this tab */
    }
    if (USE_MOCK) setMockSession(u.id);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* logging out must always succeed locally */
    }
    setUser(null);
    try {
      sessionStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setMockSession(null);
    qc.clear();
  }, [qc]);

  // the server rejected our token (expired or revoked): drop the session so guards send the user to login
  useEffect(() => {
    const onExpired = () => {
      setUser((cur) => {
        if (!cur) return cur;
        try {
          sessionStorage.removeItem(USER_KEY);
          sessionStorage.removeItem(TOKEN_KEY);
        } catch {
          /* ignore */
        }
        qc.clear();
        return null;
      });
    };
    window.addEventListener(UNAUTHENTICATED_EVENT, onExpired);
    return () => window.removeEventListener(UNAUTHENTICATED_EVENT, onExpired);
  }, [qc]);

  const updateUser = useCallback((patch: Partial<SessionUser>) => {
    setUser((cur) => {
      if (!cur) return cur;
      const next = { ...cur, ...patch };
      try {
        sessionStorage.setItem(USER_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? 'visitor',
      isAuthenticated: !!user,
      login,
      logout,
      updateUser,
    }),
    [user, login, logout, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
