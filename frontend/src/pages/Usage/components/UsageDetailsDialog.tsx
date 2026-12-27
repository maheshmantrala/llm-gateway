import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import type { UsageRecord } from '../../../types/dashboard';
import { formatUsageCost, formatUsageDate, getUsageNumber, getUsageText } from '../usageFormatting';

type UsageDetailsDialogProps = {
  record: UsageRecord | null;
  onClose: () => void;
};

export function UsageDetailsDialog({ record, onClose }: UsageDetailsDialogProps) {
  const details = record ? [
    ['Record ID', String(record.id)],
    ['User ID', String(record.userId)],
    ['Request date and time', formatUsageDate(record.createdAt)],
    ['Model', getUsageText(record.model)],
    ['Provider', getUsageText(record.provider)],
    ['Prompt tokens', formatDetailNumber(record.promptTokens)],
    ['Completion tokens', formatDetailNumber(record.completionTokens)],
    ['Total tokens', formatDetailNumber(record.totalTokens)],
    ['Estimated cost', formatUsageCost(record.estimatedCost)],
  ] : [];

  return (
    <Dialog fullWidth maxWidth="sm" onClose={onClose} open={Boolean(record)}>
      <DialogTitle className="flex items-center justify-between gap-4">
        <span>Usage record details</span>
        <IconButton aria-label="Close request details" onClick={onClose} size="small"><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {record && (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div className="rounded-xl border border-slate-700 bg-panel p-3" key={label}>
                  <dt className="text-[11px] font-medium text-slate-400">{label}</dt>
                  <dd className="mt-1 break-words text-sm font-semibold text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs leading-5 text-slate-400">
              Prompt and generated response content are not included in the usage history API.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function formatDetailNumber(value: number | null | undefined): string {
  const number = getUsageNumber(value);
  return number === null ? 'Unavailable' : number.toLocaleString();
}
