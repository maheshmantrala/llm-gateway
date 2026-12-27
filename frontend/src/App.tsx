import { AppRoutes } from './routes/AppRoutes';
import { useEffect, useState } from 'react';
import { CircularProgress } from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';

export default function App() {
  const [logoutTransition, setLogoutTransition] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const handleLogoutStarted = () => {
      setLogoutTransition(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setLogoutTransition(false), 300);
    };
    window.addEventListener('auth:logout-started', handleLogoutStarted);
    return () => {
      window.removeEventListener('auth:logout-started', handleLogoutStarted);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <div aria-hidden={logoutTransition || undefined}>
        <AppRoutes />
      </div>
      {logoutTransition && (
        <div aria-live="polite" className="auth-logout-transition fixed inset-0 z-[100] flex items-center justify-center bg-canvas/95 px-6 backdrop-blur-sm" role="status">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-surface px-5 py-4 shadow-2xl shadow-black/30">
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-indigo-400/10 text-indigo-300"><LogoutRoundedIcon fontSize="small" /><CircularProgress aria-label="Signing out" className="absolute inset-0" size={36} thickness={2} /></span>
            <span className="text-sm font-semibold text-slate-100">Signing out...</span>
          </div>
        </div>
      )}
    </>
  );
}
