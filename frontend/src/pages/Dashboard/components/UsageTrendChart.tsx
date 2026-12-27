import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { UsageTrendPoint } from '../../../types/dashboard';

type UsageTrendChartProps = {
  title: string;
  description: string;
  data: UsageTrendPoint[];
  dataKey: 'requests' | 'tokens' | 'estimatedCost';
  color: string;
  formatValue: (value: number) => string;
  loading: boolean;
  unavailable?: boolean;
};

export function UsageTrendChart({ title, description, data, dataKey, color, formatValue, loading, unavailable = false }: UsageTrendChartProps) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-700 bg-surface p-5 shadow-lg shadow-black/10" aria-label={title}>
      <div className="mb-5">
        <h3 className="font-display text-base font-bold text-slate-100">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-panel" aria-label={`${title} loading`} />
      ) : unavailable ? (
        <div className="flex h-48 items-center justify-center rounded-xl bg-rose-950/40 px-4 text-center text-sm text-rose-300">
          Analytics unavailable because usage history could not be loaded.
        </div>
      ) : data.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl bg-panel px-4 text-center text-sm text-slate-400">
          No usage records with a readable date are available to chart.
        </div>
      ) : (
        <div className="h-48 w-full" role="img" aria-label={`${title} chart based on usage records`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={18} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} width={42} tickFormatter={(value: number) => formatValue(value)} />
              <Tooltip contentStyle={{ backgroundColor: '#151e30', borderColor: '#334155', borderRadius: 12, color: '#e2e8f0' }} formatter={(value) => formatValue(Number(value ?? 0))} itemStyle={{ color }} labelStyle={{ color: '#e2e8f0' }} />
              <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={data.length < 20} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
