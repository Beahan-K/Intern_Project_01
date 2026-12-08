import type {
  AuthResponse,
  RegisterPayload,
  Student,
  StudentPayload,
  StudentsListResponse,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';
const TOKEN_STORAGE_KEY = 'scholarhub_auth_token';

let onUnauthorizedCallback: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export class ApiError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && onUnauthorizedCallback && !path.startsWith('/auth/login')) {
      onUnauthorizedCallback();
    }
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}`,
      response.status,
      data?.details
    );
  }

  return data as T;
}

export interface StudentQueryParams {
  search?: string;
  department?: string;
  status?: string;
  year?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const api = {
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getMe(): Promise<Omit<AuthResponse, 'token'>> {
    return request<Omit<AuthResponse, 'token'>>('/auth/me');
  },

  getStudents(params: StudentQueryParams = {}): Promise<StudentsListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.department && params.department !== 'all') query.set('department', params.department);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.year && params.year !== 'all') query.set('year', params.year);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<StudentsListResponse>(`/students${qs ? `?${qs}` : ''}`);
  },

  createStudent(payload: StudentPayload): Promise<{ student: Student }> {
    return request<{ student: Student }>('/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStudent(id: string, payload: StudentPayload): Promise<{ student: Student }> {
    return request<{ student: Student }>(`/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteStudent(id: string): Promise<{ message: string; id: string }> {
    return request<{ message: string; id: string }>(`/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
