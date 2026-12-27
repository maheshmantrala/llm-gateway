import type { LoginResponse } from '../types/auth';

const sessionStorageKey = 'llm-gateway.auth-session.v1';
const listeners = new Set<() => void>();

function isLoginResponse(value: unknown): value is LoginResponse {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<LoginResponse>;
  return typeof session.token === 'string'
    && session.token.length > 0
    && typeof session.tokenType === 'string'
    && session.tokenType.length > 0
    && typeof session.userId === 'number'
    && typeof session.name === 'string'
    && typeof session.email === 'string'
    && typeof session.role === 'string';
}

function readSession(): LoginResponse | null {
  try {
    const serialized = window.sessionStorage.getItem(sessionStorageKey);
    if (!serialized) return null;

    const parsed: unknown = JSON.parse(serialized);
    if (isLoginResponse(parsed)) return parsed;

    window.sessionStorage.removeItem(sessionStorageKey);
  } catch {
    // Storage can be unavailable in restricted browser contexts; memory auth still works.
  }
  return null;
}

let currentSession = typeof window === 'undefined' ? null : readSession();

export function getAuthSession(): LoginResponse | null {
  return currentSession;
}

export function subscribeAuthSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAuthSession(session: LoginResponse | null): void {
  currentSession = session;
  try {
    if (session) {
      window.sessionStorage.setItem(sessionStorageKey, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(sessionStorageKey);
    }
  } catch {
    // Keep the current tab authenticated even when browser storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}
