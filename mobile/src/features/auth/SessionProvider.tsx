import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { restoreSession, setAccessToken, setSessionExpiredHandler } from '@/api/client';
import { clearRefreshToken, loadRefreshToken, saveRefreshToken } from '@/lib/tokenStorage';
import * as authApi from './authApi';
import type { AuthTokens, UserProfile } from './types';

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionContextValue = {
  status: SessionStatus;
  user: UserProfile | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: {
    displayName: string;
    email: string;
    password: string;
    timezone: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<UserProfile | null>(null);

  const applyTokens = useCallback(async (tokens: AuthTokens) => {
    await saveRefreshToken(tokens.refreshToken);
    setAccessToken(tokens.accessToken);
    setUser(tokens.user);
    setStatus('signedIn');
  }, []);

  const clearLocalSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setStatus('signedOut');
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(clearLocalSession);
    let cancelled = false;

    (async () => {
      const stored = await loadRefreshToken();
      if (!stored) {
        if (!cancelled) setStatus('signedOut');
        return;
      }
      const tokens = await restoreSession();
      if (cancelled) return;
      if (tokens) {
        await applyTokens(tokens);
      } else {
        clearLocalSession();
      }
    })();

    return () => {
      cancelled = true;
      setSessionExpiredHandler(null);
    };
  }, [applyTokens, clearLocalSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const tokens = await authApi.login(email, password);
      await applyTokens(tokens);
    },
    [applyTokens],
  );

  const signUp = useCallback(
    async (input: { displayName: string; email: string; password: string; timezone: string }) => {
      const tokens = await authApi.register(input);
      await applyTokens(tokens);
    },
    [applyTokens],
  );

  const signOut = useCallback(async () => {
    const stored = await loadRefreshToken();
    if (stored) {
      try {
        await authApi.logout(stored);
      } catch {
        // Si el servidor no responde, la sesión local se borra igualmente.
      }
    }
    await clearRefreshToken();
    clearLocalSession();
  }, [clearLocalSession]);

  const value = useMemo(
    () => ({ status, user, signIn, signUp, signOut }),
    [status, user, signIn, signUp, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession debe usarse dentro de SessionProvider.');
  }
  return context;
}
