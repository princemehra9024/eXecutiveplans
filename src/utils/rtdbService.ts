import {
  get,
  limitToFirst,
  onValue,
  query,
  ref,
  remove,
  set,
  update
} from 'firebase/database';
import { getFirebaseClientConfig, realtimeDb } from '../lib/firebaseConfig';
import { Lead, LeadActivity } from '../types/lead';
import { DemoItem } from '../data/demosData';

export type RtdbSyncState = 'connected' | 'locked' | 'unconfigured' | 'error';

const PATH_LEADS = 'crm/leads';
const PATH_DEMOS = 'crm/demos';
const PATH_INQUIRIES = 'crm/inquiries';
const PATH_META = 'crm/meta';

/**
 * Sanitize an ID into a valid Firebase Realtime Database key segment.
 */
export function sanitizeRtdbKey(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[.#$[\]/]/g, '_');
  return cleaned || 'unknown';
}

/**
 * Recursively strip undefined fields because RTDB rejects undefined property values.
 */
function cleanForRtdb<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => cleanForRtdb(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = cleanForRtdb(val);
      }
    }
    return out as T;
  }
  return value;
}

function classifyRtdbError(err: unknown): 'locked' | 'error' {
  if (err && typeof err === 'object') {
    const code = 'code' in err ? String((err as { code?: unknown }).code || '') : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
    if (
      code.toUpperCase() === 'PERMISSION_DENIED' ||
      /permission_denied|permission denied/i.test(message)
    ) {
      return 'locked';
    }
  }
  return 'error';
}

function sortLeadsNewestFirst(leads: Lead[]): Lead[] {
  return [...leads].sort((a, b) => {
    const timeA = Date.parse(a.uploadedAt || a.createdAt || '') || 0;
    const timeB = Date.parse(b.uploadedAt || b.createdAt || '') || 0;
    return timeB - timeA;
  });
}

function normalizeLeadRecord(raw: unknown): Lead | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<Lead>;
  if (!item.id || !item.name) return null;
  return {
    ...item,
    id: String(item.id),
    name: String(item.name),
    phone: String(item.phone || ''),
    status: item.status || 'pending',
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
  };
}

function extractLeadsSnapshot(val: unknown): Lead[] {
  if (!val || typeof val !== 'object') return [];
  const items = Object.values(val as Record<string, unknown>)
    .map(normalizeLeadRecord)
    .filter((lead): lead is Lead => lead !== null);
  return sortLeadsNewestFirst(items);
}

function extractDemosSnapshot(val: unknown): DemoItem[] {
  if (!val || typeof val !== 'object') return [];
  return Object.values(val as Record<string, unknown>).filter(
    (item): item is DemoItem => Boolean(item && typeof item === 'object' && 'id' in item && 'title' in item)
  );
}

function buildMetaPatch(extra?: Record<string, unknown>): Record<string, unknown> {
  const cfg = getFirebaseClientConfig();
  return cleanForRtdb({
    projectId: cfg.projectId || 'executive-plans',
    databaseURL: cfg.databaseURL,
    lastSyncedAt: new Date().toISOString(),
    ...extra
  });
}

/**
 * Probe Realtime Database connectivity and rule permissions cleanly.
 */
export async function probeRtdbConnection(): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    await get(query(ref(realtimeDb, PATH_LEADS), limitToFirst(1)));
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Create or update a single lead in Realtime Database.
 */
export async function upsertLeadRtdb(lead: Lead): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    const key = sanitizeRtdbKey(lead.id);
    await update(ref(realtimeDb), {
      [`${PATH_LEADS}/${key}`]: cleanForRtdb(lead),
      [`${PATH_META}/lastSyncedAt`]: new Date().toISOString(),
      [`${PATH_META}/projectId`]: getFirebaseClientConfig().projectId || 'executive-plans'
    });
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Batch upsert leads into Realtime Database, optionally replacing the full collection.
 */
export async function syncLeadsBatchRtdb(
  leads: Lead[],
  replaceAll = false
): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    if (replaceAll) {
      const leadMap: Record<string, Lead> = {};
      for (const lead of leads) {
        leadMap[sanitizeRtdbKey(lead.id)] = cleanForRtdb(lead);
      }
      await update(ref(realtimeDb), {
        [PATH_LEADS]: leads.length > 0 ? leadMap : null,
        [PATH_META]: buildMetaPatch({ leadsCount: leads.length })
      });
      return 'connected';
    }

    if (leads.length === 0) return 'connected';
    const updates: Record<string, unknown> = {
      [`${PATH_META}/lastSyncedAt`]: new Date().toISOString(),
      [`${PATH_META}/projectId`]: getFirebaseClientConfig().projectId || 'executive-plans'
    };
    for (const lead of leads) {
      updates[`${PATH_LEADS}/${sanitizeRtdbKey(lead.id)}`] = cleanForRtdb(lead);
    }
    await update(ref(realtimeDb), updates);
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Delete a single lead node from Realtime Database.
 */
export async function deleteLeadRtdb(id: string): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    await update(ref(realtimeDb), {
      [`${PATH_LEADS}/${sanitizeRtdbKey(id)}`]: null,
      [`${PATH_META}/lastSyncedAt`]: new Date().toISOString()
    });
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Delete multiple lead nodes from Realtime Database in one update.
 */
export async function bulkDeleteLeadsRtdb(ids: string[]): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  if (ids.length === 0) return 'connected';
  try {
    const updates: Record<string, unknown> = {
      [`${PATH_META}/lastSyncedAt`]: new Date().toISOString()
    };
    for (const id of ids) {
      updates[`${PATH_LEADS}/${sanitizeRtdbKey(id)}`] = null;
    }
    await update(ref(realtimeDb), updates);
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Clear all leads stored under crm/leads in Realtime Database.
 */
export async function clearAllLeadsRtdb(): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    await update(ref(realtimeDb), {
      [PATH_LEADS]: null,
      [PATH_META]: buildMetaPatch({ leadsCount: 0 })
    });
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Fetch all CRM leads once from Realtime Database.
 */
export async function fetchLeadsRtdb(): Promise<{ state: RtdbSyncState; leads: Lead[] }> {
  if (!realtimeDb) return { state: 'unconfigured', leads: [] };
  try {
    const snap = await get(ref(realtimeDb, PATH_LEADS));
    return {
      state: 'connected',
      leads: snap.exists() ? extractLeadsSnapshot(snap.val()) : []
    };
  } catch (err) {
    return { state: classifyRtdbError(err), leads: [] };
  }
}

/**
 * Subscribe to real-time changes on crm/leads and return an unsubscribe cleanup callback.
 */
export function subscribeLeadsRtdb(
  onLeads: (leads: Lead[]) => void,
  onStatus?: (state: RtdbSyncState) => void
): () => void {
  if (!realtimeDb) {
    onStatus?.('unconfigured');
    return () => {};
  }

  return onValue(
    ref(realtimeDb, PATH_LEADS),
    (snapshot) => {
      onStatus?.('connected');
      onLeads(snapshot.exists() ? extractLeadsSnapshot(snapshot.val()) : []);
    },
    (err) => {
      onStatus?.(classifyRtdbError(err));
    }
  );
}

/**
 * Save a website contact inquiry to RTDB and best-effort create the matching CRM lead.
 */
export async function saveContactInquiryRtdb(payload: {
  inquiryId?: string;
  leadId?: string;
  name: string;
  email: string;
  org?: string;
  budget?: string;
  message: string;
}): Promise<{ state: RtdbSyncState; inquiryId: string; leadId: string; leadSynced: boolean }> {
  const nowIso = new Date().toISOString();
  const inquiryId =
    payload.inquiryId || `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const leadId =
    payload.leadId || `lead-web-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (!realtimeDb) {
    return { state: 'unconfigured', inquiryId, leadId, leadSynced: false };
  }

  let inquirySaved = false;
  let lastErrorState: RtdbSyncState = 'error';

  try {
    await set(
      ref(realtimeDb, `${PATH_INQUIRIES}/${sanitizeRtdbKey(inquiryId)}`),
      cleanForRtdb({
        id: inquiryId,
        leadId,
        name: payload.name,
        email: payload.email,
        org: payload.org || undefined,
        budget: payload.budget || undefined,
        message: payload.message,
        source: 'website-contact-form',
        createdAt: nowIso
      })
    );
    inquirySaved = true;
  } catch (err) {
    lastErrorState = classifyRtdbError(err);
  }

  // Write the matching CRM lead independently so strict inquiry rules do not abort lead creation
  let leadSynced = false;
  try {
    const initialActivity: LeadActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action: 'Submitted contact form on Executive Plans website',
      timestamp: nowIso
    };
    const leadRecord: Lead = {
      id: leadId,
      name: payload.name,
      phone: '',
      email: payload.email,
      company: payload.org || undefined,
      budget: payload.budget || undefined,
      status: 'pending',
      priority: 'high',
      notes: payload.message,
      activityLog: [initialActivity],
      createdAt: nowIso,
      updatedAt: nowIso,
      uploadedAt: nowIso,
      source: 'Website Form'
    };
    await set(ref(realtimeDb, `${PATH_LEADS}/${sanitizeRtdbKey(leadId)}`), cleanForRtdb(leadRecord));
    leadSynced = true;
  } catch {
    leadSynced = false;
  }

  return {
    state: inquirySaved ? 'connected' : lastErrorState,
    inquiryId,
    leadId,
    leadSynced
  };
}

/**
 * Create or update a custom website showcase demo in Realtime Database.
 */
export async function upsertDemoRtdb(demo: DemoItem): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    await set(
      ref(realtimeDb, `${PATH_DEMOS}/${sanitizeRtdbKey(demo.id)}`),
      cleanForRtdb({ ...demo, updatedAt: new Date().toISOString() })
    );
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Sync an array of custom website demos into Realtime Database without wiping unrelated nodes.
 */
export async function syncDemosBatchRtdb(demos: DemoItem[]): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  if (demos.length === 0) return 'connected';
  try {
    const updates: Record<string, unknown> = {
      [`${PATH_META}/lastSyncedAt`]: new Date().toISOString(),
      [`${PATH_META}/customDemosCount`]: demos.length
    };
    for (const demo of demos) {
      updates[`${PATH_DEMOS}/${sanitizeRtdbKey(demo.id)}`] = cleanForRtdb(demo);
    }
    await update(ref(realtimeDb), updates);
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Delete a custom website showcase demo from Realtime Database.
 */
export async function deleteDemoRtdb(id: string): Promise<RtdbSyncState> {
  if (!realtimeDb) return 'unconfigured';
  try {
    await remove(ref(realtimeDb, `${PATH_DEMOS}/${sanitizeRtdbKey(id)}`));
    return 'connected';
  } catch (err) {
    return classifyRtdbError(err);
  }
}

/**
 * Fetch custom website showcase demos once from Realtime Database.
 */
export async function fetchCustomDemosRtdb(): Promise<{ state: RtdbSyncState; demos: DemoItem[] }> {
  if (!realtimeDb) return { state: 'unconfigured', demos: [] };
  try {
    const snap = await get(ref(realtimeDb, PATH_DEMOS));
    return {
      state: 'connected',
      demos: snap.exists() ? extractDemosSnapshot(snap.val()) : []
    };
  } catch (err) {
    return { state: classifyRtdbError(err), demos: [] };
  }
}

/**
 * Subscribe to real-time updates for custom website demos in Realtime Database.
 */
export function subscribeCustomDemosRtdb(
  onDemos: (demos: DemoItem[]) => void,
  onStatus?: (state: RtdbSyncState) => void
): () => void {
  if (!realtimeDb) {
    onStatus?.('unconfigured');
    return () => {};
  }

  return onValue(
    ref(realtimeDb, PATH_DEMOS),
    (snapshot) => {
      onStatus?.('connected');
      onDemos(snapshot.exists() ? extractDemosSnapshot(snapshot.val()) : []);
    },
    (err) => {
      onStatus?.(classifyRtdbError(err));
    }
  );
}

