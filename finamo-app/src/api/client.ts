import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type {
  AppMeta,
  BudgetsResponse,
  DashboardSummary,
  ExpenseItem,
  ExpensePayload,
  ExpenseStats,
  UserProfile,
  WealthItem,
  WealthOverview,
} from './types';

function resolveApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || '127.0.0.1';
    return `http://${host}:5001`;
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const hostIp = hostUri.split(':')[0];
    if (hostIp) {
      return `http://${hostIp}:5001`;
    }
  }
  return 'http://127.0.0.1:5001';
}

export const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(fn: UnauthorizedHandler | null): void {
  onUnauthorized = fn;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Cannot reach Finamo server at ${API_BASE_URL}. Ensure FastAPI is running on port 5001.`,
      0
    );
  }

  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && options.token && onUnauthorized) {
      onUnauthorized();
    }
    let msg = `Request failed (${res.status})`;
    if (data?.detail) {
      if (typeof data.detail === 'string') {
        msg = data.detail;
      } else if (Array.isArray(data.detail) && data.detail[0]?.msg) {
        msg = data.detail[0].msg;
      }
    }
    throw new ApiError(msg, res.status);
  }

  return data as T;
}

export const api = {
  getMeta: () => request<AppMeta>('/api/v1/meta'),

  login: (email: string, password: string) =>
    request<{ access_token: string; user: UserProfile; meta: AppMeta }>('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  register: (name: string, email: string, password: string, ebi_focus: string) =>
    request<{ access_token: string; user: UserProfile; meta: AppMeta }>('/api/v1/auth/register', {
      method: 'POST',
      body: { name, email, password, ebi_focus },
    }),

  me: (token: string) =>
    request<{ user: UserProfile; meta: AppMeta }>('/api/v1/auth/me', { token }),

  updateProfile: (
    token: string,
    payload: { name: string; currency: string; monthly_income: number; ebi_focus: string }
  ) =>
    request<{ user: UserProfile }>('/api/v1/profile', {
      method: 'PUT',
      token,
      body: payload,
    }),

  changePassword: (
    token: string,
    payload: { current_password?: string; new_password: string }
  ) =>
    request<{ updated: boolean; user: UserProfile }>('/api/v1/profile/password', {
      method: 'POST',
      token,
      body: payload,
    }),

  getSummary: (token: string, month?: string) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<DashboardSummary>(`/api/v1/summary${qs}`, { token });
  },

  listExpenses: (
    token: string,
    params: { month?: string; category?: string; ebi_bucket?: string; q?: string } = {}
  ) => {
    const sp = new URLSearchParams();
    if (params.month) sp.set('month', params.month);
    if (params.category) sp.set('category', params.category);
    if (params.ebi_bucket) sp.set('ebi_bucket', params.ebi_bucket);
    if (params.q) sp.set('q', params.q);
    const qs = sp.toString() ? `?${sp.toString()}` : '';
    return request<{ items: ExpenseItem[]; stats: ExpenseStats }>(`/api/v1/expenses${qs}`, {
      token,
    });
  },

  getExpense: (token: string, id: number) =>
    request<ExpenseItem>(`/api/v1/expenses/${id}`, { token }),

  createExpense: (token: string, payload: ExpensePayload) =>
    request<ExpenseItem>('/api/v1/expenses', {
      method: 'POST',
      token,
      body: payload,
    }),

  updateExpense: (token: string, id: number, payload: ExpensePayload) =>
    request<ExpenseItem>(`/api/v1/expenses/${id}`, {
      method: 'PUT',
      token,
      body: payload,
    }),

  deleteExpense: (token: string, id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/v1/expenses/${id}`, {
      method: 'DELETE',
      token,
    }),

  listBudgets: (token: string, month?: string) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<BudgetsResponse>(`/api/v1/budgets${qs}`, { token });
  },

  upsertBudget: (
    token: string,
    payload: { category: string; month: string; limit_amount: number; alert_threshold_pct: number }
  ) =>
    request<{
      id: number;
      category: string;
      month: string;
      limit_amount: number;
      alert_threshold_pct: number;
    }>('/api/v1/budgets', {
      method: 'POST',
      token,
      body: payload,
    }),

  deleteBudget: (token: string, id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/v1/budgets/${id}`, {
      method: 'DELETE',
      token,
    }),

  getWealth: (token: string) => request<WealthOverview>('/api/v1/wealth', { token }),

  createWealth: (
    token: string,
    payload: {
      name: string;
      item_type: 'asset' | 'liability';
      category: string;
      amount: number;
      due_day?: number | null;
      notes?: string | null;
    }
  ) =>
    request<WealthItem>('/api/v1/wealth', {
      method: 'POST',
      token,
      body: payload,
    }),

  deleteWealth: (token: string, id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/v1/wealth/${id}`, {
      method: 'DELETE',
      token,
    }),
};
