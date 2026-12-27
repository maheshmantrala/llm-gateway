import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import type { UsageRecord } from '../../../types/dashboard';

type RecentRequestsTableProps = {
  records: UsageRecord[];
  currency?: string;
  loading: boolean;
  unavailable?: boolean;
};

function formatDate(value: UsageRecord['createdAt']): string {
  const date = Array.isArray(value)
    ? new Date(value[0], (value[1] ?? 1) - 1, value[2] ?? 1, value[3] ?? 0, value[4] ?? 0, value[5] ?? 0, Math.floor((value[6] ?? 0) / 1_000_000))
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function formatCost(value: number, currency?: string): string {
  if (!currency) return value.toFixed(6);
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 6 }).format(value);
  } catch {
    return `${value.toFixed(6)} ${currency}`;
  }
}

export function RecentRequestsTable({ records, currency, loading, unavailable = false }: RecentRequestsTableProps) {
  const recentRecords = records.slice(0, 8);

  return (
    <section className="rounded-2xl border border-slate-700 bg-surface shadow-lg shadow-black/10">
      <div className="flex flex-col gap-1 border-b border-slate-800 px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <h3 className="font-display text-base font-bold text-slate-100">Recent API requests</h3>
          <p className="mt-1 text-xs text-slate-500">Most recent records returned by the usage history API.</p>
        </div>
        <span className="text-xs font-medium text-slate-400">Showing up to 8 records</span>
      </div>
      {loading ? (
        <div className="space-y-3 p-6" aria-label="Recent requests loading">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-9 animate-pulse rounded-lg bg-slate-800" />)}
        </div>
      ) : unavailable ? (
        <div className="px-6 py-12 text-center text-sm text-rose-300">Request records are unavailable because the usage history API failed.</div>
      ) : recentRecords.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-200">No usage records yet</p>
          <p className="mt-1 text-sm text-slate-500">Recorded requests will appear here after they are returned by the backend.</p>
        </div>
      ) : (
        <TableContainer className="max-h-[440px]">
          <Table size="small" stickyHeader aria-label="Recent API request usage records">
            <TableHead>
              <TableRow>
                {['Date', 'Model', 'Provider', 'Prompt tokens', 'Completion tokens', 'Total tokens', 'Estimated cost'].map((heading) => (
                  <TableCell key={heading} sx={{ backgroundColor: '#151e30', color: '#94a3b8', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{heading}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {recentRecords.map((record) => (
                <TableRow hover key={record.id}>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: '#cbd5e1', fontSize: 12 }}>{formatDate(record.createdAt)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: '#f1f5f9', fontSize: 12, fontWeight: 600 }}>{record.model}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: '#cbd5e1', fontSize: 12 }}>{record.provider}</TableCell>
                  <TableCell sx={{ color: '#cbd5e1', fontSize: 12 }}>{record.promptTokens.toLocaleString()}</TableCell>
                  <TableCell sx={{ color: '#cbd5e1', fontSize: 12 }}>{record.completionTokens.toLocaleString()}</TableCell>
                  <TableCell sx={{ color: '#cbd5e1', fontSize: 12 }}>{record.totalTokens.toLocaleString()}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: '#cbd5e1', fontSize: 12 }}>{formatCost(record.estimatedCost, currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </section>
  );
}
