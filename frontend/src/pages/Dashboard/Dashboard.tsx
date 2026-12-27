import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import TokenRoundedIcon from '@mui/icons-material/TokenRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { Alert, Button, LinearProgress } from '@mui/material';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { getAuthErrorMessage } from '../../services/auth';
import { getBudgetSummary, getUsageHistory } from '../../services/dashboard';
import type { BudgetSummary, UsageRecord, UsageTrendPoint } from '../../types/dashboard';
import { DashboardMetricCard } from './components/DashboardMetricCard';
import { RecentRequestsTable } from './components/RecentRequestsTable';
import { UsageTrendChart } from './components/UsageTrendChart';

type UsageState =
  | { status: 'loading' }
  | { status: 'ready'; records: UsageRecord[] }
  | { status: 'error'; message: string };

type BudgetState =
  | { status: 'loading' }
  | { status: 'ready'; budget: BudgetSummary }
  | { status: 'missing' }
  | { status: 'error'; message: string };

function parseRecordDate(value: UsageRecord['createdAt']): Date | null {
  const date = Array.isArray(value)
    ? new Date(value[0], (value[1] ?? 1) - 1, value[2] ?? 1, value[3] ?? 0, value[4] ?? 0, value[5] ?? 0, Math.floor((value[6] ?? 0) / 1_000_000))
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildUsageTrend(records: UsageRecord[]): UsageTrendPoint[] {
  const daily = new Map<string, UsageTrendPoint>();
  for (const record of records) {
    const date = parseRecordDate(record.createdAt);
    if (!date) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const point = daily.get(key) ?? {
      date: key,
      label: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date),
      requests: 0,
      tokens: 0,
      estimatedCost: 0,
    };
    point.requests += 1;
    point.tokens += record.totalTokens;
    point.estimatedCost += record.estimatedCost;
    daily.set(key, point);
  }
  return [...daily.values()].sort((left, right) => left.date.localeCompare(right.date));
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function formatCurrency(value: number, currency?: string): string {
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 6 }).format(value);
    } catch {
      return `${value.toFixed(6)} ${currency}`;
    }
  }
  return value.toFixed(6);
}

function isBudgetMissing(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

type BudgetOverviewProps = {
  state: BudgetState;
  onRetry: () => void;
};

function BudgetOverview({ state, onRetry }: BudgetOverviewProps) {
  if (state.status === 'loading') {
    return <div className="h-52 animate-pulse rounded-2xl border border-slate-700 bg-surface" aria-label="Budget overview loading" />;
  }

  return (
    <section className="rounded-2xl border border-slate-700 bg-surface p-5 shadow-lg shadow-black/10 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-indigo-300 uppercase">Backend budget data</p>
          <h2 className="mt-2 font-display text-lg font-bold text-slate-100">Monthly budget</h2>
          <p className="mt-1 text-sm text-slate-400">Values below come directly from the budget API.</p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-400/10 text-indigo-300">
          <AccountBalanceWalletOutlinedIcon fontSize="small" />
        </span>
      </div>
      {state.status === 'missing' ? (
        <div className="mt-5 rounded-xl bg-panel p-4 text-sm text-slate-300">No monthly budget is configured for this account.</div>
      ) : state.status === 'error' ? (
        <Alert
          action={<Button color="inherit" onClick={onRetry} size="small" startIcon={<RefreshRoundedIcon />}>Retry</Button>}
          className="mt-5"
          severity="error"
        >
          Budget data is unavailable: {state.message}
        </Alert>
      ) : (
        <BudgetValues budget={state.budget} />
      )}
    </section>
  );
}

function BudgetValues({ budget }: { budget: BudgetSummary }) {
  const usagePercent = budget.monthlyLimit > 0 ? (budget.usedAmount / budget.monthlyLimit) * 100 : 0;
  const progress = Math.min(100, Math.max(0, usagePercent));
  return (
    <div className="mt-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <BudgetValue label="Monthly limit" value={formatCurrency(budget.monthlyLimit, budget.currency)} />
        <BudgetValue label="Used amount" value={formatCurrency(budget.usedAmount, budget.currency)} />
        <BudgetValue label="Remaining amount" value={formatCurrency(budget.remainingAmount, budget.currency)} emphasis />
      </div>
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
          <span className="font-medium text-slate-600">Usage percentage</span>
          <span className="font-bold text-slate-100">{Number.isFinite(usagePercent) ? `${usagePercent.toFixed(1)}%` : 'Unavailable'}</span>
        </div>
        <LinearProgress
          aria-label="Monthly budget usage percentage"
          className="rounded-full"
          color={usagePercent >= 90 ? 'warning' : 'primary'}
          sx={{ height: 8, backgroundColor: '#e2e8f0' }}
          value={progress}
          variant="determinate"
        />
      <p className="mt-2 text-xs text-slate-500">Usage is calculated from the backend-reported used amount and monthly limit.</p>
      </div>
    </div>
  );
}

function BudgetValue({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="rounded-xl bg-panel p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-bold ${emphasis ? 'text-emerald-300' : 'text-slate-100'}`}>{value}</p>
    </div>
  );
}

export function Dashboard() {
  const [usageState, setUsageState] = useState<UsageState>({ status: 'loading' });
  const [budgetState, setBudgetState] = useState<BudgetState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setUsageState({ status: 'loading' });
    setBudgetState({ status: 'loading' });

    void getUsageHistory().then((records) => {
      if (active) setUsageState({ status: 'ready', records });
    }).catch((error: unknown) => {
      if (active) setUsageState({ status: 'error', message: getAuthErrorMessage(error, 'Please try again.') });
    });

    void getBudgetSummary().then((budget) => {
      if (active) setBudgetState({ status: 'ready', budget });
    }).catch((error: unknown) => {
      if (!active) return;
      if (isBudgetMissing(error)) setBudgetState({ status: 'missing' });
      else setBudgetState({ status: 'error', message: getAuthErrorMessage(error, 'Please try again.') });
    });

    return () => { active = false; };
  }, [reloadKey]);

  const usageLoading = usageState.status === 'loading';
  const usageUnavailable = usageState.status === 'error';
  const records = usageState.status === 'ready' ? usageState.records : [];
  const budget = budgetState.status === 'ready' ? budgetState.budget : undefined;
  const trend = buildUsageTrend(records);
  const requestCount = records.length;
  const tokenCount = records.reduce((total, record) => total + record.totalTokens, 0);
  const estimatedCost = records.reduce((total, record) => total + record.estimatedCost, 0);
  const costCurrency = budget?.currency;
  const retry = () => setReloadKey((key) => key + 1);

  return (
    <div className="mx-auto max-w-[1500px] py-7 sm:py-9">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[0.17em] text-indigo-300 uppercase">Workspace overview</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">Your AI gateway, at a glance.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Usage summaries are derived from recorded requests. Budget values are supplied by the backend.</p>
        </div>
        <Button onClick={retry} startIcon={<RefreshRoundedIcon />} sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700 }} variant="outlined">
          Refresh data
        </Button>
      </div>

      {usageUnavailable && (
        <Alert
          action={<Button color="inherit" onClick={retry} size="small">Retry usage</Button>}
          className="mb-5"
          severity="error"
        >
          Usage history is unavailable: {usageState.message}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardMetricCard
          detail={usageUnavailable ? 'Usage history could not be loaded.' : 'Count of usage records returned by the backend.'}
          icon={<AutoAwesomeOutlinedIcon fontSize="small" />}
          label="Total API Requests"
          loading={usageLoading}
          tone="indigo"
          value={usageUnavailable ? 'Unavailable' : formatNumber(requestCount)}
        />
        <DashboardMetricCard
          detail={usageUnavailable ? 'Usage history could not be loaded.' : 'Sum of total tokens in returned usage records.'}
          icon={<TokenRoundedIcon fontSize="small" />}
          label="Total Tokens Used"
          loading={usageLoading}
          tone="cyan"
          value={usageUnavailable ? 'Unavailable' : formatNumber(tokenCount)}
        />
        <DashboardMetricCard
          detail={usageUnavailable ? 'Usage history could not be loaded.' : costCurrency ? `Summed from records; currency ${costCurrency}.` : 'Summed from records; currency is not supplied by usage history.'}
          icon={<AttachMoneyRoundedIcon fontSize="small" />}
          label="Total Estimated Cost"
          loading={usageLoading}
          tone="violet"
          value={usageUnavailable ? 'Unavailable' : formatCurrency(estimatedCost, costCurrency)}
        />
        <DashboardMetricCard
          detail={budgetState.status === 'missing' ? 'No monthly budget is configured.' : budgetState.status === 'error' ? 'Budget API data is unavailable.' : 'Current amount returned by the budget API.'}
          icon={<TrendingUpRoundedIcon fontSize="small" />}
          label="Remaining Monthly Budget"
          loading={budgetState.status === 'loading'}
          tone="emerald"
          value={budget ? formatCurrency(budget.remainingAmount, budget.currency) : budgetState.status === 'missing' ? 'Not configured' : budgetState.status === 'error' ? 'Unavailable' : '—'}
        />
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-50">Usage analytics</h2>
            <p className="mt-1 text-sm text-slate-400">Daily values calculated from returned usage records; no backend analytics endpoint is available.</p>
          </div>
          <span className="w-fit rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1 text-xs font-semibold text-indigo-200">Derived from usage history</span>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <UsageTrendChart color="#4f46e5" data={trend} dataKey="requests" description="Count of records grouped by their creation date." formatValue={formatNumber} loading={usageLoading} title="API requests over time" unavailable={usageUnavailable} />
          <UsageTrendChart color="#0891b2" data={trend} dataKey="tokens" description="Total tokens grouped by their creation date." formatValue={formatNumber} loading={usageLoading} title="Token usage over time" unavailable={usageUnavailable} />
          <UsageTrendChart color="#7c3aed" data={trend} dataKey="estimatedCost" description="Estimated cost grouped by record date." formatValue={(value) => formatCurrency(value, costCurrency)} loading={usageLoading} title="Estimated cost trends" unavailable={usageUnavailable} />
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.8fr)]">
        <RecentRequestsTable currency={costCurrency} loading={usageLoading} records={records} unavailable={usageUnavailable} />
        <BudgetOverview onRetry={retry} state={budgetState} />
      </section>
    </div>
  );
}
