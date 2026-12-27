import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import { NavLink } from 'react-router-dom';

const navigation = [
  { label: 'Overview', to: '/dashboard', icon: <DashboardRoundedIcon fontSize="small" /> },
  { label: 'Playground', to: '/playground', icon: <TerminalRoundedIcon fontSize="small" /> },
  { label: 'Usage history', to: '/usage', icon: <HistoryRoundedIcon fontSize="small" /> },
  { label: 'Budget', to: '/budget', icon: <AccountBalanceWalletOutlinedIcon fontSize="small" /> },
];

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-slate-800 bg-surface px-4 text-slate-300 transition-transform duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
    >
      <div className="flex h-[76px] items-center justify-between px-2">
        <NavLink aria-label="LLM Gateway home" className="flex items-center gap-3" onClick={onClose} to="/dashboard">
          <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/40">
            <AutoAwesomeOutlinedIcon fontSize="small" />
          </span>
          <span>
            <span className="block font-display text-sm font-bold tracking-wide text-white">LLM Gateway</span>
            <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">Developer console</span>
          </span>
        </NavLink>
        <button aria-label="Close navigation" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden" onClick={onClose} type="button">
          <CloseRoundedIcon fontSize="small" />
        </button>
      </div>

      <div aria-label="Current workspace" className="mt-4 flex items-center gap-3 rounded-xl border border-slate-700 bg-panel p-3 text-left">
        <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white">MA</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-white">Mahesh AI Workspace</span>
          <span className="mt-1 block text-[11px] text-slate-500">Personal workspace</span>
        </span>
      </div>

      <div className="mt-9 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-600 uppercase">Workspace</div>
      <nav aria-label="Main navigation" className="mt-3 space-y-1">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            className={({ isActive }) => `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${isActive ? 'bg-indigo-400/15 text-white' : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'}`}
            onClick={onClose}
            to={item.to}
          >
            <span className="text-slate-500 group-hover:text-slate-300">{item.icon}</span>
            {item.label}
            {item.to === '/playground' && <span className="ml-auto rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400">NEW</span>}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-600 uppercase">Resources</div>
      <div className="mt-3 space-y-1">
        <a className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-100" href="https://platform.openai.com/docs" rel="noreferrer" target="_blank">
          <MenuBookOutlinedIcon className="text-slate-500" fontSize="small" />
          Documentation
        </a>
        <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-500">
          <BarChartOutlinedIcon className="text-slate-600" fontSize="small" />
          Analytics <span className="ml-auto rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold text-amber-300">Soon</span>
        </div>
      </div>

      <div className="mt-auto mb-4 rounded-xl border border-slate-800 bg-panel p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-300">Gateway status</span>
          <span className="relative inline-flex size-2 rounded-full bg-indigo-400" />
        </div>
        <p className="mt-1.5 text-[10px] leading-4 text-slate-500">Check backend reachability in AI Playground</p>
      </div>
    </aside>
  );
}
