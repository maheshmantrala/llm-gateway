import axios from 'axios';
import { api } from './api';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
} from '../types/auth';

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/api/v1/auth/login', request);
  return response.data;
}

export async function register(request: RegisterRequest): Promise<RegisterResponse> {
  const response = await api.post<RegisterResponse>('/api/v1/auth/register', request);
  return response.data;
}

export async function requestPasswordReset(request: ForgotPasswordRequest): Promise<void> {
  await api.post<string>('/api/v1/auth/forgot-password', request);
}

export async function resetPassword(request: ResetPasswordRequest): Promise<string> {
  const response = await api.post<string>('/api/v1/auth/reset-password', request);
  return response.data;
}

export function getAuthErrorMessage(error: unknown, fallback = 'Request failed. Please try again.'): string {
  if (!axios.isAxiosError(error)) return fallback;

  const responseData: unknown = error.response?.data;
  if (typeof responseData === 'string' && responseData.trim()) return responseData;

  if (responseData && typeof responseData === 'object') {
    const data = responseData as { message?: unknown; errors?: unknown };
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.errors)) {
      const messages = data.errors.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
      if (messages.length) return messages.join(' ');
    }
  }

  if (!error.response) return 'Could not reach the LLM Gateway server. Check that the backend is running and try again.';
  return fallback;
}

export function getResetPasswordErrorMessage(error: unknown): string {
  const message = getAuthErrorMessage(error, 'Could not reset your password. Request a new reset link and try again.');
  if (message.toLowerCase().includes('invalid or expired reset token')) {
    return 'This reset link is invalid, expired, or has already been used. Request a new reset link to continue.';
  }
  return message;
}
