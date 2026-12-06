import { DemoItem } from '../data/demosData';
import { Lead, LeadStatus } from '../types/lead';
import { AUTH_STORAGE_KEY } from './leadCsv';
import {
  bulkDeleteLeadsFirestore,
  deleteDemoFirestore,
  deleteLeadFirestore,
  upsertDemoFirestore,
  upsertLeadFirestore,
  upsertLeadsBatchFirestore
} from './firestoreService';

export const CRM_TOKEN_STORAGE_KEY = 'ep_executive_crm_token_v1';

export function getStoredCrmToken(): string {
  return sessionStorage.getItem(CRM_TOKEN_STORAGE_KEY) || '';
}

export function setStoredCrmToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(CRM_TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem(AUTH_STORAGE_KEY, 'authorized');
  } else {
    sessionStorage.removeItem(CRM_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export interface ApiHealthResponse {
  status: 'ok' | 'error';
  engine?: string;
  emailConfigured?: boolean;
  firebaseConfigured?: boolean;
  leadsCount?: number;
  customDemosCount?: number;
  inquiriesCount?: number;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredCrmToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...init, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: string }).error)
        : `HTTP ${res.status}`;
    throw new ApiError(errMsg, res.status);
  }
  return data as T;
}

/* ─── HEALTH & AUTH ─────────────────────────────────────────────────────────── */

export async function checkBackendHealthApi(): Promise<ApiHealthResponse> {
  return apiRequest<ApiHealthResponse>('/api/health');
}

export async function loginCrmApi(
  passcode: string
): Promise<{ status: 'ok'; token: string } | { status: 'invalid'; error: string } | { status: 'offline' }> {
  try {
    const res = await apiRequest<{ ok: boolean; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode })
    });
    if (res.ok && res.token) {
      setStoredCrmToken(res.token);
      return { status: 'ok', token: res.token };
    }
    return { status: 'invalid', error: 'Invalid executive passcode.' };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        return { status: 'invalid', error: err.message };
      }
      return { status: 'offline' };
    }
    return { status: 'offline' };
  }
}

export async function verifyCrmSessionApi(): Promise<'valid' | 'invalid' | 'offline'> {
  if (!getStoredCrmToken()) {
    try {
      await checkBackendHealthApi();
      return 'invalid';
    } catch {
      return 'offline';
    }
  }

  try {
    await apiRequest<{ authenticated: boolean }>('/api/auth/session');
    return 'valid';
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return 'invalid';
    }
    return 'offline';
  }
}

export async function logoutCrmApi(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // clear local session regardless of network state
  } finally {
    setStoredCrmToken(null);
  }
}

/* ─── LEADS CRM API ─────────────────────────────────────────────────────────── */

export async function fetchLeadsApi(): Promise<Lead[]> {
  const res = await apiRequest<{ leads: Lead[] }>('/api/leads');
  return res.leads;
}

export async function createLeadApi(lead: Lead): Promise<Lead> {
  const res = await apiRequest<{ lead: Lead }>('/api/leads', {
    method: 'POST',
    body: JSON.stringify(lead)
  });
  void upsertLeadFirestore(res.lead);
  return res.lead;
}

export async function importLeadsApi(
  leads: Lead[]
): Promise<{ inserted: Lead[]; duplicateCount: number; leads: Lead[] }> {
  const res = await apiRequest<{ inserted: Lead[]; duplicateCount: number; leads: Lead[] }>('/api/leads/import', {
    method: 'POST',
    body: JSON.stringify({ leads })
  });
  void upsertLeadsBatchFirestore(res.inserted);
  return res;
}

export async function syncLocalLeadsApi(leads: Lead[]): Promise<{ leads: Lead[]; imported: number }> {
  const res = await apiRequest<{ leads: Lead[]; imported: number }>('/api/leads/sync', {
    method: 'POST',
    body: JSON.stringify({ leads })
  });
  void upsertLeadsBatchFirestore(res.leads);
  return res;
}

export async function updateLeadApi(id: string, patch: Partial<Lead>): Promise<Lead> {
  const res = await apiRequest<{ lead: Lead }>(`/api/leads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  });
  void upsertLeadFirestore(res.lead);
  return res.lead;
}

export async function bulkUpdateStatusApi(
  ids: string[],
  status: LeadStatus,
  statusLabel: string
): Promise<Lead[]> {
  const res = await apiRequest<{ leads: Lead[] }>('/api/leads/bulk-status', {
    method: 'PATCH',
    body: JSON.stringify({ ids, status, statusLabel })
  });
  const updated = res.leads.filter((l) => ids.includes(l.id));
  void upsertLeadsBatchFirestore(updated);
  return res.leads;
}

export async function deleteLeadApi(id: string): Promise<void> {
  await apiRequest(`/api/leads/${encodeURIComponent(id)}`, { method: 'DELETE' });
  void deleteLeadFirestore(id);
}

export async function bulkDeleteLeadsApi(ids: string[]): Promise<void> {
  await apiRequest('/api/leads/bulk', {
    method: 'DELETE',
    body: JSON.stringify({ ids })
  });
  void bulkDeleteLeadsFirestore(ids);
}

export async function deleteBatchApi(batchId: string): Promise<void> {
  await apiRequest(`/api/leads/batch/${encodeURIComponent(batchId)}`, { method: 'DELETE' });
}

export async function clearAllLeadsApi(): Promise<void> {
  await apiRequest('/api/leads/all', { method: 'DELETE' });
}

export async function restoreSampleLeadsApi(): Promise<Lead[]> {
  const res = await apiRequest<{ leads: Lead[] }>('/api/leads/restore', { method: 'POST' });
  void upsertLeadsBatchFirestore(res.leads);
  return res.leads;
}

/* ─── CUSTOM WEBSITE DEMOS API ──────────────────────────────────────────────── */

export async function fetchCustomDemosApi(): Promise<DemoItem[]> {
  const res = await apiRequest<{ demos: DemoItem[] }>('/api/demos');
  return res.demos;
}

export async function createCustomDemoApi(demo: DemoItem): Promise<DemoItem> {
  const res = await apiRequest<{ demo: DemoItem }>('/api/demos', {
    method: 'POST',
    body: JSON.stringify(demo)
  });
  void upsertDemoFirestore(res.demo);
  return res.demo;
}

export async function deleteCustomDemoApi(id: string): Promise<void> {
  await apiRequest(`/api/demos/${encodeURIComponent(id)}`, { method: 'DELETE' });
  void deleteDemoFirestore(id);
}

