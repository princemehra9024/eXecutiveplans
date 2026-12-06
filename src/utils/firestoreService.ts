import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  setDoc,
  writeBatch
} from 'firebase/firestore';
import { DemoItem } from '../data/demosData';
import { Lead } from '../types/lead';
import { firestoreDb } from '../lib/firebaseConfig';

function cleanForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cleanForFirestore(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = cleanForFirestore(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function upsertLeadFirestore(lead: Lead): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    await setDoc(doc(firestoreDb, 'leads', lead.id), cleanForFirestore(lead), { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function upsertLeadsBatchFirestore(leads: Lead[]): Promise<boolean> {
  if (!firestoreDb || leads.length === 0) return false;
  try {
    const chunkSize = 400;
    for (let i = 0; i < leads.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      const chunk = leads.slice(i, i + chunkSize);
      for (const lead of chunk) {
        batch.set(doc(firestoreDb, 'leads', lead.id), cleanForFirestore(lead), { merge: true });
      }
      await batch.commit();
    }
    return true;
  } catch {
    return false;
  }
}

export async function deleteLeadFirestore(id: string): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    await deleteDoc(doc(firestoreDb, 'leads', id));
    return true;
  } catch {
    return false;
  }
}

export async function bulkDeleteLeadsFirestore(ids: string[]): Promise<boolean> {
  if (!firestoreDb || ids.length === 0) return false;
  try {
    const chunkSize = 400;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      for (const id of ids.slice(i, i + chunkSize)) {
        batch.delete(doc(firestoreDb, 'leads', id));
      }
      await batch.commit();
    }
    return true;
  } catch {
    return false;
  }
}

export async function probeFirestoreConnection(): Promise<'connected' | 'unconfigured' | 'locked'> {
  if (!firestoreDb) return 'unconfigured';
  try {
    await getDocsFromServer(collection(firestoreDb, 'leads'));
    return 'connected';
  } catch {
    return 'locked';
  }
}

export async function saveContactInquiryFirestore(payload: {
  name: string;
  email: string;
  org?: string;
  budget?: string;
  message: string;
}): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    const id = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(
      doc(firestoreDb, 'inquiries', id),
      cleanForFirestore({
        id,
        ...payload,
        createdAt: new Date().toISOString()
      })
    );
    return true;
  } catch {
    return false;
  }
}

export async function upsertDemoFirestore(demo: DemoItem): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    await setDoc(doc(firestoreDb, 'demos', demo.id), cleanForFirestore(demo), { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function deleteDemoFirestore(id: string): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    await deleteDoc(doc(firestoreDb, 'demos', id));
    return true;
  } catch {
    return false;
  }
}
