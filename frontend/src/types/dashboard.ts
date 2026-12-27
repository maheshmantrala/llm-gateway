export type UsageRecord = {
  id: number;
  userId: number;
  model: string;
  provider: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: number;
  /** LocalDateTime JSON serialization is not runtime-verified by the API contract. */
  createdAt: string | number[];
};

export type BudgetSummary = {
  userId: number;
  monthlyLimit: number;
  usedAmount: number;
  remainingAmount: number;
  currency: string;
};

export type UsageTrendPoint = {
  date: string;
  label: string;
  requests: number;
  tokens: number;
  estimatedCost: number;
};
