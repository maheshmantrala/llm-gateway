import { Button, CircularProgress } from '@mui/material';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';

const pageNames: Record<string, string> = {
  '/dashboard': 'Overview',
  '/playground': 'Playground',
  '/usage': 'Usage history',
  '/budget': 'Budget management',
};

type TopbarProps = {
  onMenuClick: () => void;
};

export function Topbar({ onMenuClick }: TopbarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const pageName = pageNames[pathname] ?? 'Workspace';

  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-800 bg-surface/95 px-5 text-slate-100 backdrop-blur sm:px-8 lg:px-10">
      <div className="flex items-center gap-3">
        <button aria-label="Open navigation" className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white lg:hidden" onClick={onMenuClick} type="button">
          <MenuRoundedIcon />
        </button>
        <div>
          <div className="text-[11px] font-medium text-slate-500">Workspace / <span className="text-slate-300">{pageName}</span></div>
          <h2 className="mt-0.5 font-display text-sm font-bold text-slate-100">{pageName}</h2>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-slate-500 md:flex">
          <SearchRoundedIcon fontSize="small" />
          <span className="text-xs">Search anything...</span>
          <kbd className="ml-auto rounded border border-slate-700 bg-slate-800 px-1 py-0.5 text-[9px] text-slate-400">⌘ K</kbd>
        </div>
        <button aria-label="Notifications" className="relative rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100" type="button">
          <NotificationsNoneRoundedIcon fontSize="small" />
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-indigo-400 ring-2 ring-surface" />
        </button>
        <span className="hidden h-7 w-px bg-slate-700 sm:block" />
        <span className="hidden text-right sm:block">
          <span className="block text-xs font-semibold text-slate-100">
            {session?.name ?? 'Workspace user'}
          </span>
          <span className="block text-[10px] text-slate-500">
            {session?.role ?? 'Signed in'}
          </span>
        </span>
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-indigo-400/15 text-[11px] font-bold text-indigo-200 ring-1 ring-indigo-300/20">
          {session?.name?.slice(0, 1).toUpperCase() ?? 'U'}
        </span>
        {session && (
          <Button
            onClick={() => {
              if (isSigningOut) return;
              setIsSigningOut(true);
              setLogoutError('');
              try {
                // Session credentials are cleared synchronously; the transition only covers navigation.
                signOut();
                window.dispatchEvent(new Event('auth:logout-started'));
                navigate('/login', { replace: true, state: { signedOut: true } });
              } catch {
                setIsSigningOut(false);
                setLogoutError('Sign out could not be completed. Please try again.');
              }
            }}
            startIcon={isSigningOut ? <CircularProgress color="inherit" size={13} /> : undefined}
            size="small"
            disabled={isSigningOut}
            sx={{ textTransform: 'none', fontWeight: 700 }}
            type="button"
            variant="outlined"
          >
            {isSigningOut ? 'Signing out...' : 'Log out'}
          </Button>
        )}
        {logoutError && <span className="max-w-40 text-[10px] leading-4 text-rose-300" role="alert">{logoutError}</span>}
      </div>
    </header>
  );
}
