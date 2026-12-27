import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-layout-enter min-h-screen bg-canvas text-slate-100">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}
      <div className="min-h-screen lg:pl-[264px]">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <main className="min-h-[calc(100vh-76px)] bg-canvas px-5 pb-12 text-slate-100 sm:px-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
