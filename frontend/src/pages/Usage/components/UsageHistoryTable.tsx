import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip } from '@mui/material';
import type { UsageRecord } from '../../../types/dashboard';
import { formatUsageCost, formatUsageDate, getUsageNumber, getUsageText } from '../usageFormatting';

type UsageHistoryTableProps = {
  records: UsageRecord[];
  loading: boolean;
  onInspect: (record: UsageRecord) => void;
};

export function UsageHistoryTable({ records, loading, onInspect }: UsageHistoryTableProps) {
  if (loading) {
    return (
      <div className="space-y-3 p-5" aria-label="Usage history loading">
        {Array.from({ length: 6 }, (_, index) => <div className="h-12 animate-pulse rounded-lg bg-slate-800" key={index} />)}
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="text-sm font-semibold text-slate-200">No requests match these filters</p>
        <p className="mt-1 text-sm text-slate-400">Try a different search, or clear filters to see all returned usage records.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 p-4 md:hidden">
        {records.map((record) => (
          <article className="rounded-xl border border-slate-700 bg-panel p-4" key={record.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-100">{getUsageText(record.model, 'Model unavailable')}</p>
                <p className="mt-1 text-xs text-slate-400">{getUsageText(record.provider, 'Provider unavailable')}</p>
                <p className="mt-2 text-[11px] text-slate-500">{formatUsageDate(record.createdAt)}</p>
              </div>
              <Tooltip title="View request details">
                <IconButton aria-label={`View details for record ${record.id}`} onClick={() => onInspect(record)} size="small" sx={{ color: '#a5b4fc' }}>
                  <VisibilityOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-700 pt-3 text-xs">
              <MobileValue label="Prompt tokens" value={formatNumber(record.promptTokens)} />
              <MobileValue label="Completion tokens" value={formatNumber(record.completionTokens)} />
              <MobileValue label="Total tokens" value={formatNumber(record.totalTokens)} />
              <MobileValue label="Estimated cost" value={formatUsageCost(record.estimatedCost)} />
            </div>
          </article>
        ))}
      </div>

      <TableContainer className="hidden md:block">
        <Table aria-label="LLM usage history" size="small">
          <TableHead>
            <TableRow>
              {['Request date and time', 'Model', 'Provider', 'Prompt tokens', 'Completion tokens', 'Total tokens', 'Estimated cost', ''].map((heading, index) => (
                <TableCell key={heading || `details-${index}`} sx={{ backgroundColor: '#151e30', color: '#94a3b8', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{heading}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {records.map((record) => (
              <TableRow hover key={record.id}>
                <TableCell sx={bodyCellSx}>{formatUsageDate(record.createdAt)}</TableCell>
                <TableCell sx={{ ...bodyCellSx, color: '#f1f5f9', fontWeight: 600 }}>{getUsageText(record.model, 'Model unavailable')}</TableCell>
                <TableCell sx={bodyCellSx}>{getUsageText(record.provider, 'Provider unavailable')}</TableCell>
                <TableCell sx={bodyCellSx}>{formatNumber(record.promptTokens)}</TableCell>
                <TableCell sx={bodyCellSx}>{formatNumber(record.completionTokens)}</TableCell>
                <TableCell sx={bodyCellSx}>{formatNumber(record.totalTokens)}</TableCell>
                <TableCell sx={bodyCellSx}>{formatUsageCost(record.estimatedCost)}</TableCell>
                <TableCell align="right">
                  <Tooltip title="View available record details">
                    <IconButton aria-label={`View details for record ${record.id}`} onClick={() => onInspect(record)} size="small" sx={{ color: '#a5b4fc' }}>
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}

function formatNumber(value: number | null | undefined): string {
  const amount = getUsageNumber(value);
  return amount === null ? 'Unavailable' : amount.toLocaleString();
}

function MobileValue({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex min-w-0 flex-col gap-1">
      <span className="text-[10px] text-slate-500">{label}</span>
      <span className="truncate font-semibold text-slate-200">{value}</span>
    </p>
  );
}

const bodyCellSx = { color: '#cbd5e1', fontSize: 12, whiteSpace: 'nowrap' as const };
