import { api } from './api';
import type { BudgetSummary, UsageRecord } from '../types/dashboard';

export async function getUsageHistory(): Promise<UsageRecord[]> {
  const response = await api.get<UsageRecord[]>('/api/v1/llm/usage');
  return response.data;
}

export async function getBudgetSummary(): Promise<BudgetSummary> {
  const response = await api.get<BudgetSummary>('/api/v1/llm/budget');
  return response.data;
}

export async function updateBudget(monthlyLimit: number): Promise<BudgetSummary> {
  const response = await api.post<BudgetSummary>('/api/v1/llm/budget', { monthlyLimit });
  return response.data;
}
