import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded';
import type { GenerateResponse } from '../../../types/playground';

type RequestInsightsProps = {
  response: GenerateResponse;
  latencyMs: number;
  currency?: string;
};

function formatCost(value: number, currency?: string): string {
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 8 }).format(value);
    } catch {
      return `${value.toFixed(8)} ${currency}`;
    }
  }
  return value.toFixed(8);
}

export function RequestInsights({ response, latencyMs, currency }: RequestInsightsProps) {
  const items = [
    { label: 'Model', value: response.model },
    { label: 'Provider', value: response.provider },
    { label: 'Prompt tokens', value: response.usage.promptTokens.toLocaleString() },
    { label: 'Completion tokens', value: response.usage.completionTokens.toLocaleString() },
    { label: 'Total tokens', value: response.usage.totalTokens.toLocaleString() },
    { label: 'Estimated cost', value: formatCost(response.estimatedCost, currency) },
    { label: 'Client round trip', value: `${(latencyMs / 1000).toFixed(2)} s` },
  ];

  return (
    <section className="mt-4 rounded-2xl border border-stroke bg-surface p-4 sm:p-5" aria-label="Request insights">
      <div className="mb-4 flex items-center gap-2">
        <QueryStatsRoundedIcon className="text-indigo-300" fontSize="small" />
        <h3 className="text-sm font-bold text-slate-100">Request insights</h3>
        <span className="ml-auto text-right text-[10px] text-slate-500">Cost currency is not included in this response · latency is client round trip</span>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <div className="min-w-0 rounded-xl border border-stroke bg-field px-3 py-2.5" key={item.label}>
            <dt className="truncate text-[10px] font-semibold text-slate-500">{item.label}</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-slate-200" title={item.value}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
