import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, LinearProgress, TextField } from '@mui/material';
import axios from 'axios';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAuthErrorMessage } from '../../services/auth';
import { getBudgetSummary, updateBudget } from '../../services/dashboard';
import type { BudgetSummary } from '../../types/dashboard';

type BudgetState = { status: 'loading' } | { status: 'ready'; budget: BudgetSummary } | { status: 'missing' } | { status: 'error'; message: string };

function isMissingBudget(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function getNumber(value: number): number | null {
  return Number.isFinite(value) ? value : null;
}

export function Budget() {
  const { session } = useAuth();
  const isAdmin = session?.role.toUpperCase() === 'ADMIN';
  const [state, setState] = useState<BudgetState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [limitInput, setLimitInput] = useState('');
  const [limitError, setLimitError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    void getBudgetSummary().then((budget) => {
      if (active) setState({ status: 'ready', budget });
    }).catch((error: unknown) => {
      if (!active) return;
      if (isMissingBudget(error)) setState({ status: 'missing' });
      else setState({ status: 'error', message: getAuthErrorMessage(error, 'Please try again.') });
    });
    return () => { active = false; };
  }, [reloadKey]);

  const parsedLimit = limitInput.trim() ? Number(limitInput) : Number.NaN;
  const validateLimit = (): boolean => {
    if (!limitInput.trim()) { setLimitError('Enter a monthly budget limit.'); return false; }
    if (!Number.isFinite(parsedLimit) || parsedLimit < 0.01) { setLimitError('Enter a valid amount of at least 0.01.'); return false; }
    setLimitError('');
    return true;
  };

  const openConfirmation = () => {
    setSaveError('');
    if (validateLimit()) setConfirmOpen(true);
  };

  const saveBudget = async () => {
    setSaving(true);
    setSaveError('');
    setSuccessMessage('');
    try {
      await updateBudget(parsedLimit);
      const refreshed = await getBudgetSummary();
      setState({ status: 'ready', budget: refreshed });
      setSuccessMessage('Your monthly budget was updated. Values below reflect the latest backend response.');
      setLimitInput('');
      setConfirmOpen(false);
    } catch (error: unknown) {
      setSaveError(getAuthErrorMessage(error, 'Could not update the budget. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const retry = () => { setSuccessMessage(''); setReloadKey((key) => key + 1); };
  const budget = state.status === 'ready' ? state.budget : null;
  const limit = budget ? getNumber(budget.monthlyLimit) : null;
  const used = budget ? getNumber(budget.usedAmount) : null;
  const remaining = budget ? getNumber(budget.remainingAmount) : null;
  const percent = limit !== null && limit > 0 && used !== null ? (used / limit) * 100 : null;
  const exhausted = remaining !== null && remaining <= 0 || (percent !== null && percent >= 100);
  const highUsage = percent !== null && percent >= 75;
  const progressTone = exhausted ? 'error' : highUsage ? 'warning' : 'primary';
  const currency = budget?.currency || '';

  return (
    <div className="mx-auto max-w-[1200px] py-7 sm:py-9">
      <header className="mb-7">
        <p className="mb-2 text-xs font-bold tracking-[0.17em] text-indigo-300 uppercase">Spend controls</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">Budget management</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Monitor your monthly LLM spend and keep the budget returned by the gateway in view.</p>
      </header>

      {successMessage && <Alert className="mb-5" icon={<CheckCircleOutlineRoundedIcon />} onClose={() => setSuccessMessage('')} severity="success">{successMessage}</Alert>}

      {state.status === 'loading' ? <BudgetSkeleton /> : state.status === 'error' ? (
        <Alert action={<Button color="inherit" onClick={retry} size="small" startIcon={<RefreshRoundedIcon />}>Retry</Button>} severity="error">Budget data could not be loaded: {state.message}</Alert>
      ) : state.status === 'missing' ? (
        <section className="rounded-2xl border border-slate-700 bg-surface p-6 shadow-lg shadow-black/10 sm:p-8">
          <EmptyBudget />
          {isAdmin && <BudgetEditor error={saveError} input={limitInput} inputError={limitError} onChange={(value) => { setLimitInput(value); setLimitError(''); }} onSave={openConfirmation} saving={saving} />}
        </section>
      ) : budget ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
          <BudgetOverview budget={budget} exhausted={exhausted} highUsage={highUsage} percent={percent} progressTone={progressTone} />
          {isAdmin ? <BudgetEditor error={saveError} input={limitInput} inputError={limitError} onChange={(value) => { setLimitInput(value); setLimitError(''); }} onSave={openConfirmation} saving={saving} /> : <AccessNote />}
        </div>
      ) : null}

      <Dialog fullWidth maxWidth="xs" onClose={() => !saving && setConfirmOpen(false)} open={confirmOpen}>
        <DialogTitle>Update monthly budget?</DialogTitle>
        <DialogContent><DialogContentText>Set your monthly budget limit to {formatMoney(parsedLimit, currency || 'USD')}? The backend will apply this change to the authenticated admin’s own budget.</DialogContentText></DialogContent>
        <DialogActions>
          <Button disabled={saving} onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button disabled={saving} onClick={() => void saveBudget()} variant="contained">{saving ? 'Saving…' : 'Confirm update'}</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

function BudgetSkeleton() {
  return <div aria-label="Budget loading" className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]"><div className="h-80 animate-pulse rounded-2xl border border-slate-700 bg-surface" /><div className="h-64 animate-pulse rounded-2xl border border-slate-700 bg-surface" /></div>;
}

function EmptyBudget() {
  return <div className="py-8 text-center">
    <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-400/10 text-indigo-300"><AccountBalanceWalletOutlinedIcon /></span>
    <h2 className="mt-4 font-display text-xl font-bold text-slate-100">No budget configured</h2>
    <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">The backend has not configured a monthly budget for this account. Utilization is unavailable until a budget exists.</p>
  </div>;
}

function BudgetOverview({ budget, percent, exhausted, highUsage, progressTone }: { budget: BudgetSummary; percent: number | null; exhausted: boolean; highUsage: boolean; progressTone: 'primary' | 'warning' | 'error' }) {
  const currency = budget.currency;
  const used = getNumber(budget.usedAmount);
  const limit = getNumber(budget.monthlyLimit);
  const remaining = getNumber(budget.remainingAmount);
  const statusLabel = exhausted ? 'Budget exhausted' : highUsage ? 'High usage' : 'Within budget';
  const statusColor = exhausted ? 'text-rose-300 bg-rose-400/10 border-rose-400/20' : highUsage ? 'text-amber-200 bg-amber-400/10 border-amber-400/20' : 'text-emerald-200 bg-emerald-400/10 border-emerald-400/20';
  return <section className="rounded-2xl border border-slate-700 bg-surface p-5 shadow-lg shadow-black/10 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-bold tracking-[0.14em] text-indigo-300 uppercase">Backend budget data</p><h2 className="mt-2 font-display text-xl font-bold text-slate-100">Monthly utilization</h2><p className="mt-1 text-sm text-slate-400">Balances are reported by the budget API.</p></div>
      <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusColor}`}>{statusLabel}</span>
    </div>
    <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <BudgetValue icon={<SavingsOutlinedIcon fontSize="small" />} label="Monthly limit" value={limit === null ? 'Unavailable' : formatMoney(limit, currency)} />
      <BudgetValue icon={<AttachMoneyRoundedIcon fontSize="small" />} label="Used amount" value={used === null ? 'Unavailable' : formatMoney(used, currency)} />
      <BudgetValue icon={<AccountBalanceWalletOutlinedIcon fontSize="small" />} label="Remaining" value={remaining === null ? 'Unavailable' : formatMoney(remaining, currency)} emphasis={remaining !== null && remaining > 0} />
    </div>
    <div className="mt-7 rounded-xl border border-slate-700 bg-panel p-4 sm:p-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div><p className="text-sm font-semibold text-slate-200">Budget consumed</p><p className="mt-1 text-xs text-slate-500">Calculated from backend used amount ÷ monthly limit.</p></div>
        <span className={`shrink-0 font-display text-xl font-bold ${exhausted ? 'text-rose-300' : highUsage ? 'text-amber-200' : 'text-slate-100'}`}>{percent === null || !Number.isFinite(percent) ? 'Unavailable' : `${percent.toFixed(1)}%`}</span>
      </div>
      {percent === null || !Number.isFinite(percent) ? <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-surface px-3 py-3 text-xs text-slate-400"><ErrorOutlineRoundedIcon fontSize="small" /> Percentage unavailable because valid limit and used values were not returned.</div> : <LinearProgress aria-label="Budget utilization" color={progressTone} sx={{ height: 10, borderRadius: 999, backgroundColor: '#273449' }} value={Math.min(100, Math.max(0, percent))} variant="determinate" />}
      {percent !== null && percent > 100 && <p className="mt-2 text-xs text-rose-300">Usage is above the configured limit.</p>}
    </div>
    <p className="mt-4 text-xs text-slate-500">Currency: {currency || 'Unavailable'}. Budget amounts and usage are authoritative from the backend.</p>
  </section>;
}

function BudgetValue({ label, value, icon, emphasis = false }: { label: string; value: string; icon: ReactNode; emphasis?: boolean }) {
  return <div className="min-w-0 rounded-xl border border-slate-700/80 bg-panel p-4"><span className="flex size-8 items-center justify-center rounded-lg bg-indigo-400/10 text-indigo-300">{icon}</span><p className="mt-3 text-xs font-medium text-slate-400">{label}</p><p className={`mt-1 break-words text-lg font-bold ${emphasis ? 'text-emerald-300' : 'text-slate-100'}`}>{value}</p></div>;
}

function BudgetEditor({ input, inputError, error, saving, onChange, onSave }: { input: string; inputError: string; error: string; saving: boolean; onChange: (value: string) => void; onSave: () => void }) {
  return <section className="rounded-2xl border border-slate-700 bg-surface p-5 shadow-lg shadow-black/10 sm:p-6">
    <p className="text-xs font-bold tracking-[0.14em] text-indigo-300 uppercase">Administrator control</p>
    <h2 className="mt-2 font-display text-lg font-bold text-slate-100">Update your monthly limit</h2>
    <p className="mt-1 text-sm leading-6 text-slate-400">This form is available to admins. The current backend endpoint updates the authenticated admin’s own budget.</p>
    {error && <Alert className="mt-4" severity="error">{error}</Alert>}
    <div className="mt-5 space-y-4">
      <TextField fullWidth error={Boolean(inputError)} helperText={inputError || 'Enter an amount greater than or equal to 0.01.'} label="Monthly limit" onChange={(event) => onChange(event.target.value)} slotProps={{ htmlInput: { min: '0.01', step: '0.01' } }} type="number" value={input} />
      <Button disabled={saving} fullWidth onClick={onSave} startIcon={<AccountBalanceWalletOutlinedIcon />} sx={{ textTransform: 'none', fontWeight: 700 }} variant="contained">Review budget update</Button>
      <p className="text-xs leading-5 text-slate-500">Backend authorization remains required. A USER account cannot update a budget, even if a request is manually sent.</p>
    </div>
  </section>;
}

function AccessNote() {
  return <section className="rounded-2xl border border-slate-700 bg-surface p-5 sm:p-6"><p className="text-xs font-bold tracking-[0.14em] text-slate-400 uppercase">Budget controls</p><h2 className="mt-2 font-display text-lg font-bold text-slate-100">View access</h2><p className="mt-2 text-sm leading-6 text-slate-400">You can view your own budget. Updating a budget is restricted to ADMIN accounts by the backend.</p></section>;
}
