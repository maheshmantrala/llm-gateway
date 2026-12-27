import type { UsageRecord } from '../../types/dashboard';

export function getUsageText(value: string | null | undefined, fallback = 'Unavailable'): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

export function getUsageNumber(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function parseUsageDate(value: UsageRecord['createdAt'] | null | undefined): Date | null {
  if (Array.isArray(value)) {
    const [year, month, day, hour = 0, minute = 0, second = 0, nanoseconds = 0] = value;
    if (![year, month, day].every(Number.isFinite)) return null;
    const date = new Date(year, month - 1, day, hour, minute, second, Math.floor(nanoseconds / 1_000_000));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatUsageDate(value: UsageRecord['createdAt'] | null | undefined): string {
  const date = parseUsageDate(value);
  if (!date) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function formatUsageCost(value: number | null | undefined): string {
  const amount = getUsageNumber(value);
  return amount === null ? 'Unavailable' : amount.toFixed(6);
}
