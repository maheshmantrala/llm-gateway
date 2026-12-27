import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { LoginResponse } from '../types/auth';
import { getAuthSession, setAuthSession, subscribeAuthSession } from '../services/authSession';

type AuthContextValue = {
  session: LoginResponse | null;
  isAuthenticated: boolean;
  signIn: (session: LoginResponse) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

/** Session state is shared through one store and persisted for the current browser tab. */
export function AuthProvider({ children }: AuthProviderProps) {
  const session = useSyncExternalStore(subscribeAuthSession, getAuthSession, getAuthSession);
  const location = useLocation();
  const navigate = useNavigate();
  const signIn = useCallback((nextSession: LoginResponse) => setAuthSession(nextSession), []);
  const signOut = useCallback(() => setAuthSession(null), []);

  useEffect(() => {
    function handleUnauthorized() {
      if (!getAuthSession()) return;
      const from = location.pathname === '/login'
        ? undefined
        : { pathname: location.pathname, search: location.search, hash: location.hash };
      signOut();
      navigate('/login', { replace: true, state: from ? { from } : undefined });
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [location.hash, location.pathname, location.search, navigate, signOut]);

  const value: AuthContextValue = {
    session,
    isAuthenticated: session !== null,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
