import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'login' | 'register' | 'recovery';
};

const brandCopy = {
  login: {
    eyebrow: 'LLM GATEWAY · DEVELOPER ACCESS',
    title: 'Your AI infrastructure. One gateway.',
    description: 'Manage AI requests, keep spend in view, and understand how your applications use language models from one developer workspace.',
  },
  register: {
    eyebrow: 'START BUILDING WITH CLARITY',
    title: 'One workspace for every AI request.',
    description: 'Create your gateway account to bring request activity, token usage, and budget visibility into a single place.',
  },
  recovery: {
    eyebrow: 'ACCOUNT ACCESS',
    title: 'Your gateway workspace, securely within reach.',
    description: 'Use your account email to recover access and continue managing your AI infrastructure.',
  },
};

const highlights = [
  { label: 'Unified AI access', detail: 'A managed path from app to model' },
  { label: 'Usage visibility', detail: 'Requests and tokens at a glance' },
  { label: 'Budget controls', detail: 'Keep monthly spend in view' },
];

export function AuthShell({ title, description, children, footer, variant = 'recovery' }: AuthShellProps) {
  const location = useLocation();
  const copy = brandCopy[variant];
  const transitionKey = `${location.pathname}${location.search}`;

  return (
    <main className="min-h-screen overflow-hidden bg-canvas px-3 py-3 sm:px-6 sm:py-5 lg:px-8 lg:py-4 xl:px-10">
      <div className="auth-page-enter mx-auto grid min-h-[calc(100vh-1.5rem)] w-full max-w-[1440px] grid-cols-1 overflow-hidden rounded-[28px] border border-slate-800/90 bg-surface shadow-[0_32px_100px_-48px_rgba(0,0,0,0.95)] sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.04fr_0.96fr]">
        <aside className="relative hidden overflow-hidden border-r border-slate-800 bg-[#0b1120] p-7 lg:flex lg:flex-col xl:p-10">
          <div aria-hidden="true" className="auth-ambient auth-ambient-one pointer-events-none absolute -top-32 -left-28 size-[28rem] rounded-full bg-indigo-600/15 blur-[100px]" />
          <div aria-hidden="true" className="auth-ambient auth-ambient-two pointer-events-none absolute right-[-130px] bottom-[-120px] size-[30rem] rounded-full bg-violet-600/10 blur-[110px]" />
          <BrandLogo />

          <div className="relative z-10 mt-10 max-w-[590px] xl:mt-14">
            <p className="text-[10px] font-bold tracking-[0.22em] text-indigo-300 uppercase">{copy.eyebrow}</p>
            <h2 className="mt-5 max-w-[560px] font-display text-4xl leading-[1.13] font-bold tracking-[-0.04em] text-white xl:text-[52px]">{copy.title}</h2>
            <p className="mt-5 max-w-[490px] text-[15px] leading-7 text-slate-400">{copy.description}</p>
          </div>

          <NetworkArtwork />

          <div className="relative z-10 mt-auto grid grid-cols-3 gap-3 border-t border-slate-800/90 pt-6">
            {highlights.map((item, index) => (
              <div className="min-w-0" key={item.label}>
                <span className="mb-3 flex size-7 items-center justify-center rounded-lg border border-indigo-300/15 bg-indigo-400/[0.07] text-[10px] font-bold text-indigo-200">0{index + 1}</span>
                <p className="text-xs font-semibold text-slate-200">{item.label}</p>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">{item.detail}</p>
              </div>
            ))}
          </div>
        </aside>

        <section className="relative flex items-center justify-center px-5 py-7 sm:px-10 sm:py-8 lg:px-9 lg:py-6 xl:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute top-0 right-0 size-72 rounded-full bg-indigo-500/[0.055] blur-[90px] lg:hidden" />
          <div className="auth-content-enter relative z-10 w-full max-w-[440px]" key={transitionKey}>
            <div className="mb-9 flex items-center justify-between lg:hidden">
              <BrandLogo compact />
              <span className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-[10px] font-semibold tracking-wide text-slate-400">DEVELOPER ACCESS</span>
            </div>

            {(variant === 'login' || variant === 'register') && (
              <nav aria-label="Authentication" className="mb-6 grid grid-cols-2 rounded-xl border border-slate-800 bg-[#0c1322] p-1">
                <AuthTab active={variant === 'login'} to="/login">Sign in</AuthTab>
                <AuthTab active={variant === 'register'} to="/register">Create account</AuthTab>
              </nav>
            )}

            <div className="mb-7">
              <p className="mb-2 text-[10px] font-bold tracking-[0.2em] text-indigo-300 uppercase">{variant === 'register' ? 'Developer onboarding' : variant === 'login' ? 'Developer workspace' : 'Account recovery'}</p>
              <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.03em] text-slate-50 sm:text-[32px]">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </div>

            {children}

            {footer && variant === 'recovery' && <div className="mt-7 border-t border-slate-800 pt-5 text-center text-xs leading-5 text-slate-400 sm:text-sm">{footer}</div>}
            {variant === 'recovery' && <p className="mt-5 text-center text-[10px] tracking-wide text-slate-600">LLM Gateway <span aria-hidden="true">·</span> Secure developer access</p>}
          </div>
        </section>
      </div>
    </main>
  );
}

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link aria-label="LLM Gateway sign in" className="relative z-10 inline-flex w-fit items-center gap-3" to="/login">
      <span className={`flex items-center justify-center rounded-xl border border-indigo-300/15 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/40 ${compact ? 'size-9' : 'size-11'}`}><AutoAwesomeRoundedIcon fontSize="small" /></span>
      <span className={`font-display font-bold tracking-tight text-slate-100 ${compact ? 'text-sm' : 'text-base'}`}>LLM Gateway<span className="ml-2 align-middle text-[9px] font-semibold tracking-[0.13em] text-indigo-300 uppercase">Developer Access</span></span>
    </Link>
  );
}

function AuthTab({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  return <Link aria-current={active ? 'page' : undefined} className={`rounded-lg px-3 py-2.5 text-center text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 ${active ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-200'}`} to={to}>{children}</Link>;
}

function NetworkArtwork() {
  return (
    <div aria-hidden="true" className="relative z-10 mt-5 mb-8 flex min-h-[215px] flex-1 items-center justify-center xl:mt-8">
      <div className="absolute h-[230px] w-[420px] max-w-full rounded-[50%] border border-indigo-300/[0.08] [transform:rotate(-13deg)]" />
      <div className="absolute h-[170px] w-[360px] max-w-full rounded-[50%] border border-violet-300/[0.10] [transform:rotate(19deg)]" />
      <svg className="absolute h-full w-full max-w-[520px] overflow-visible" fill="none" viewBox="0 0 520 260">
        <path d="M62 142 158 83l102 54 91-84 107 66M158 83l22 112 80-58 66 68 44-152M180 195l146 52 35-84 97-44M260 137l101 81M62 142l118 53" stroke="url(#gateway-lines)" strokeOpacity=".62" strokeWidth="1.2" />
        <defs><linearGradient id="gateway-lines" x1="50" x2="470" y1="50" y2="220" gradientUnits="userSpaceOnUse"><stop stopColor="#818CF8" /><stop offset=".55" stopColor="#A78BFA" /><stop offset="1" stopColor="#38BDF8" /></linearGradient></defs>
        {[[62,142],[158,83],[260,137],[351,53],[458,119],[180,195],[326,247],[361,218],[405,66]].map(([cx, cy], index) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} fill={index === 2 ? '#C4B5FD' : '#818CF8'} fillOpacity={index === 2 ? '.95' : '.72'} r={index === 2 ? 5 : 3} />)}
        <circle cx="260" cy="137" fill="#A78BFA" fillOpacity=".16" r="22" /><circle cx="260" cy="137" fill="#C4B5FD" fillOpacity=".12" r="38" />
      </svg>
      <div className="relative mt-2 flex size-[92px] items-center justify-center rounded-[26px] border border-indigo-200/20 bg-gradient-to-br from-indigo-400/15 via-[#161d37]/85 to-violet-400/10 shadow-[0_0_80px_-20px_rgba(129,140,248,0.42)] backdrop-blur-xl">
        <AutoAwesomeRoundedIcon sx={{ color: '#c4b5fd', fontSize: 36 }} />
        <span className="absolute -right-2 -bottom-2 flex size-7 items-center justify-center rounded-full border border-emerald-300/25 bg-emerald-400/10 text-[8px] text-emerald-300">API</span>
      </div>
      <span className="absolute bottom-4 left-[7%] rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-[10px] font-medium text-slate-400 shadow-xl">application request</span>
      <span className="absolute top-5 right-[8%] rounded-full border border-indigo-300/15 bg-indigo-400/[0.07] px-3 py-1.5 text-[10px] font-medium text-indigo-200 shadow-xl">managed gateway</span>
    </div>
  );
}
