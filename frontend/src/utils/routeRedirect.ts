import type { Location } from 'react-router-dom';

type AuthRedirectState = {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>;
};

export function getAuthRedirectTarget(state: unknown): string {
  if (!state || typeof state !== 'object' || !('from' in state)) return '/dashboard';

  const from = (state as AuthRedirectState).from;
  if (!from || typeof from.pathname !== 'string') return '/dashboard';
  if (!from.pathname.startsWith('/') || from.pathname.startsWith('//')) return '/dashboard';

  const search = typeof from.search === 'string' ? from.search : '';
  const hash = typeof from.hash === 'string' ? from.hash : '';
  return `${from.pathname}${search}${hash}`;
}
