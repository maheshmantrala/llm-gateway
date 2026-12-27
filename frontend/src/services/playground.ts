import { api } from './api';
import type { GenerateRequest, GenerateResponse } from '../types/playground';

export const supportedModels = [
  { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', isConfiguredDefault: true },
] as const;

export async function generateResponse(request: GenerateRequest, signal?: AbortSignal): Promise<GenerateResponse> {
  const result = await api.post<GenerateResponse>('/api/v1/llm/generate', request, { signal });
  return result.data;
}

export async function checkBackendHealth(): Promise<boolean> {
  const result = await api.get<string>('/api/v1/health');
  return result.status === 200;
}
