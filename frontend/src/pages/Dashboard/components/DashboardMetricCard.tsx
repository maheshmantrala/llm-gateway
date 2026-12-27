import type { ReactNode } from 'react';
import { Skeleton } from '@mui/material';

type DashboardMetricCardProps = {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  tone: 'indigo' | 'cyan' | 'violet' | 'emerald';
  loading?: boolean;
};

const toneStyles = {
  indigo: 'bg-indigo-400/10 text-indigo-300',
  cyan: 'bg-cyan-400/10 text-cyan-300',
  violet: 'bg-violet-400/10 text-violet-300',
  emerald: 'bg-emerald-400/10 text-emerald-300',
};

export function DashboardMetricCard({ label, value, detail, icon, tone, loading = false }: DashboardMetricCardProps) {
  return (
    <section className="rounded-2xl border border-slate-700 bg-surface p-5 shadow-lg shadow-black/10 sm:p-6" aria-label={label}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          {loading ? <Skeleton className="mt-2" height={37} width="68%" /> : <p className="mt-2 truncate font-display text-2xl font-bold tracking-tight text-slate-50">{value}</p>}
          {loading ? <Skeleton className="mt-1" height={17} width="86%" /> : <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>}
        </div>
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${toneStyles[tone]}`}>{icon}</span>
      </div>
    </section>
  );
}
