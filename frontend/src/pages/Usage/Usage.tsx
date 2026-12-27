import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import TokenRoundedIcon from '@mui/icons-material/TokenRounded';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Alert, Button, FormControl, InputAdornment, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { getAuthErrorMessage } from '../../services/auth';
import { getUsageHistory } from '../../services/dashboard';
import type { UsageRecord } from '../../types/dashboard';
import { DashboardMetricCard } from '../Dashboard/components/DashboardMetricCard';
import { UsageDetailsDialog } from './components/UsageDetailsDialog';
import { UsageHistoryTable } from './components/UsageHistoryTable';
import { formatUsageCost, getUsageNumber, getUsageText, parseUsageDate } from './usageFormatting';

type UsageState = { status: 'loading' } | { status: 'ready'; records: UsageRecord[] } | { status: 'error'; message: string };
type SortBy = 'date-desc' | 'date-asc' | 'cost-desc' | 'cost-asc';

function sum(records: UsageRecord[], field: 'promptTokens' | 'completionTokens' | 'totalTokens' | 'estimatedCost'): number {
  return records.reduce((total, record) => total + (getUsageNumber(record[field]) ?? 0), 0);
}

function formatCount(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function Usage() {
  const [state, setState] = useState<UsageState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [model, setModel] = useState('all');
  const [provider, setProvider] = useState('all');
  const [sortBy, setSortBy] = useState<SortBy>('date-desc');
  const [selectedRecord, setSelectedRecord] = useState<UsageRecord | null>(null);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    void getUsageHistory().then((records) => {
      if (active) setState({ status: 'ready', records: Array.isArray(records) ? records : [] });
    }).catch((error: unknown) => {
      if (active) setState({ status: 'error', message: getAuthErrorMessage(error, 'Please try again.') });
    });
    return () => { active = false; };
  }, [reloadKey]);

  const records = state.status === 'ready' ? state.records : [];
  const models = useMemo(() => uniqueValues(records.map((record) => record.model)), [records]);
  const providers = useMemo(() => uniqueValues(records.map((record) => record.provider)), [records]);
  const visibleRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return records.filter((record) => {
      const recordModel = getUsageText(record.model, '').toLocaleLowerCase();
      const recordProvider = getUsageText(record.provider, '').toLocaleLowerCase();
      return (model === 'all' || record.model === model)
        && (provider === 'all' || record.provider === provider)
        && (!normalizedQuery || recordModel.includes(normalizedQuery) || recordProvider.includes(normalizedQuery));
    }).sort((left, right) => {
      if (sortBy.startsWith('date')) {
        const leftDate = parseUsageDate(left.createdAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
        const rightDate = parseUsageDate(right.createdAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
        return sortBy === 'date-desc' ? rightDate - leftDate : leftDate - rightDate;
      }
      const costDifference = (getUsageNumber(left.estimatedCost) ?? 0) - (getUsageNumber(right.estimatedCost) ?? 0);
      return sortBy === 'cost-desc' ? -costDifference : costDifference;
    });
  }, [model, provider, query, records, sortBy]);

  const clearFilters = () => { setQuery(''); setModel('all'); setProvider('all'); setSortBy('date-desc'); };
  const retry = () => setReloadKey((key) => key + 1);

  return (
    <div className="mx-auto max-w-[1500px] py-7 sm:py-9">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[0.17em] text-indigo-300 uppercase">Request activity</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">Usage history</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Explore recorded LLM requests and the token usage and estimated cost returned by the gateway.</p>
        </div>
        <Button onClick={retry} startIcon={<RefreshRoundedIcon />} sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700 }} variant="outlined">Refresh history</Button>
      </header>

      {state.status === 'error' ? (
        <Alert action={<Button color="inherit" onClick={retry} size="small">Retry</Button>} className="mb-6" severity="error">
          Usage history could not be loaded: {state.message}
        </Alert>
      ) : null}

      <section aria-label="Derived usage summary">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-100">Usage summary</h2>
          <span className="rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1 text-[11px] font-semibold text-indigo-200">Derived from returned records</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <DashboardMetricCard detail="Count of records in the current API response." icon={<AutoAwesomeOutlinedIcon fontSize="small" />} label="Total requests" loading={state.status === 'loading'} tone="indigo" value={state.status === 'error' ? 'Unavailable' : formatCount(records.length)} />
          <DashboardMetricCard detail="Sum of prompt tokens in returned records." icon={<TokenRoundedIcon fontSize="small" />} label="Prompt tokens" loading={state.status === 'loading'} tone="cyan" value={state.status === 'error' ? 'Unavailable' : formatCount(sum(records, 'promptTokens'))} />
          <DashboardMetricCard detail="Sum of completion tokens in returned records." icon={<TokenRoundedIcon fontSize="small" />} label="Completion tokens" loading={state.status === 'loading'} tone="violet" value={state.status === 'error' ? 'Unavailable' : formatCount(sum(records, 'completionTokens'))} />
          <DashboardMetricCard detail="Sum of total tokens in returned records." icon={<TokenRoundedIcon fontSize="small" />} label="Total tokens" loading={state.status === 'loading'} tone="emerald" value={state.status === 'error' ? 'Unavailable' : formatCount(sum(records, 'totalTokens'))} />
          <DashboardMetricCard detail="Summed estimate; usage records do not supply a currency." icon={<AttachMoneyRoundedIcon fontSize="small" />} label="Estimated cost" loading={state.status === 'loading'} tone="violet" value={state.status === 'error' ? 'Unavailable' : formatUsageCost(sum(records, 'estimatedCost'))} />
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-700 bg-surface shadow-lg shadow-black/10" aria-label="Usage history records">
        <div className="border-b border-slate-700 p-5 sm:p-6">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 className="font-display text-xl font-bold text-slate-50">Requests</h2><p className="mt-1 text-sm text-slate-400">Search and filter records returned for your account.</p></div>
            {state.status === 'ready' && <p className="text-xs text-slate-500">Showing {visibleRecords.length} of {records.length} records</p>}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_repeat(3,minmax(150px,1fr))_auto]">
            <TextField fullWidth label="Search model or provider" onChange={(event) => setQuery(event.target.value)} value={query} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
            <FilterSelect label="Model" value={model} onChange={(event) => setModel(event.target.value)} options={models} />
            <FilterSelect label="Provider" value={provider} onChange={(event) => setProvider(event.target.value)} options={providers} />
            <FormControl fullWidth size="small">
              <InputLabel id="usage-sort-label">Sort by</InputLabel>
              <Select label="Sort by" labelId="usage-sort-label" onChange={(event: SelectChangeEvent) => setSortBy(event.target.value as SortBy)} value={sortBy}>
                <MenuItem value="date-desc">Newest date</MenuItem><MenuItem value="date-asc">Oldest date</MenuItem><MenuItem value="cost-desc">Highest cost</MenuItem><MenuItem value="cost-asc">Lowest cost</MenuItem>
              </Select>
            </FormControl>
            <Button onClick={clearFilters} startIcon={<FilterAltOffRoundedIcon />} sx={{ minHeight: 40, whiteSpace: 'nowrap', textTransform: 'none' }} variant="text">Clear filters</Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500"><CalendarMonthRoundedIcon sx={{ fontSize: 14 }} /> Filters and sorting use fields available in the loaded response.</p>
        </div>
        {state.status === 'loading' ? <UsageHistoryTable loading onInspect={setSelectedRecord} records={[]} /> : state.status === 'error' ? null : records.length === 0 ? (
          <div className="px-6 py-14 text-center"><p className="text-sm font-semibold text-slate-200">No usage records yet</p><p className="mt-1 text-sm text-slate-400">Requests will appear here after they are recorded by the gateway.</p></div>
        ) : <UsageHistoryTable loading={false} onInspect={setSelectedRecord} records={visibleRecords} />}
      </section>
      <UsageDetailsDialog onClose={() => setSelectedRecord(null)} record={selectedRecord} />
    </div>
  );
}

function uniqueValues(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => typeof value === 'string' && value.trim().length > 0))].sort((left, right) => left.localeCompare(right));
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (event: SelectChangeEvent) => void }) {
  return (
    <FormControl fullWidth size="small">
      <InputLabel id={`usage-${label.toLowerCase()}-label`}>{label}</InputLabel>
      <Select label={label} labelId={`usage-${label.toLowerCase()}-label`} onChange={onChange} value={value}>
        <MenuItem value="all">All {label.toLowerCase()}s</MenuItem>
        {options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
      </Select>
    </FormControl>
  );
}
