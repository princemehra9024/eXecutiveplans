import { Lead, LeadStatus, LeadActivity, CsvImportResult, CsvBatchSummary } from '../types/lead';

export function toLocalDateTimeValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createActivityEntry(action: string, timestamp?: string): LeadActivity {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    timestamp: timestamp || new Date().toISOString()
  };
}

export const INITIAL_LEADS: Lead[] = [
  {
    id: 'lead-1',
    name: 'Aarav Singhania',
    phone: '+91 98290 12345',
    email: 'aarav@singhaniagroup.com',
    company: 'Singhania Real Estate & Infra',
    status: 'interested',
    notes: 'Very interested in redesigning luxury web portal. High budget enterprise project.',
    recallDate: new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 16),
    recallNote: 'Call back after board meeting to confirm proposal milestones.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    source: 'Referral'
  },
  {
    id: 'lead-2',
    name: 'Vikramaditya Rathore',
    phone: '+91 94140 88765',
    email: 'vikram@rajputanaheritage.in',
    company: 'Rajputana Heritage Resorts',
    status: 'recall',
    notes: 'Needs mobile booking app and custom 3D web showcase for luxury properties.',
    recallDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16),
    recallNote: 'Wants quotation review on Zoom at 4:30 PM.',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    source: 'Website Form'
  },
  {
    id: 'lead-3',
    name: 'Rohan Deshmukh',
    phone: '+91 91670 44321',
    email: 'rohan.d@fintechscale.io',
    company: 'FinTechScale Technologies',
    status: 'pending',
    notes: 'Inbound lead through LinkedIn. Looking for complete frontend redesign and design systems.',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    source: 'LinkedIn'
  },
  {
    id: 'lead-4',
    name: 'Pooja Kashyap',
    phone: '+91 98880 77112',
    email: 'pooja@zenithcosmetics.com',
    company: 'Zenith Global Cosmetics',
    status: 'converted',
    notes: 'Contract signed! Starting brand guidelines and e-commerce web design.',
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    source: 'Direct Pitch'
  },
  {
    id: 'lead-5',
    name: 'Deepak Sharma',
    phone: '+91 97720 11984',
    email: 'deepak@sharmatraders.co',
    company: 'Sharma Wholesale Logistics',
    status: 'not_interested',
    notes: 'Looking for a basic 5,000 INR template site. Not a fit for Executive bespoke projects.',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    source: 'Cold Call'
  }
];

export const STORAGE_KEY = 'ep_executive_leads_db_v1';
export const AUTH_STORAGE_KEY = 'ep_executive_crm_pass_v1';
export const MASTER_PASSWORD = 'piyuuu27';

/** Load leads from localStorage */
export function loadSavedLeads(): Lead[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_LEADS));
      return INITIAL_LEADS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_LEADS;
  } catch {
    return INITIAL_LEADS;
  }
}

/** Save leads to localStorage */
export function persistLeads(leads: Lead[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  } catch (err) {
    console.error('Failed to save leads to storage', err);
  }
}

/** Parse CSV row taking quotes into account */
function parseCsvLine(line: string, delimiter: string = ','): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/** Normalize status string */
function normalizeStatus(val: string): LeadStatus {
  const s = val.toLowerCase().replace(/[^a-z]/g, '');
  if (s.includes('interest') && !s.includes('not')) return 'interested';
  if (s.includes('notinterest') || s.includes('cold') || s.includes('reject') || s.includes('dead')) return 'not_interested';
  if (s.includes('recall') || s.includes('callback') || s.includes('call') || s.includes('followup')) return 'recall';
  if (s.includes('convert') || s.includes('won') || s.includes('client') || s.includes('closed')) return 'converted';
  return 'pending';
}

/** Normalize phone to last 10 digits for duplicate matching */
export function normalizePhoneKey(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return digits;
  return digits.slice(-10);
}

/** Local YYYY-MM-DD key so IST/local midnight matches user's clock */
export function getLocalDateKey(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isUploadedToday(lead: Lead): boolean {
  const dateStr = lead.uploadedAt || lead.createdAt;
  return getLocalDateKey(dateStr) === getLocalDateKey(new Date().toISOString());
}

export function formatLocalDateLabel(dateKey: string): string {
  if (!dateKey) return 'Earlier';
  const todayKey = getLocalDateKey(new Date().toISOString());
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yest.toISOString());

  if (dateKey === todayKey) return "Today's Uploads";
  if (dateKey === yesterdayKey) return "Yesterday's Uploads";
  const [y, m, d] = dateKey.split('-').map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  return parsed.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function summarizeCsvBatches(leads: Lead[]): CsvBatchSummary[] {
  const map = new Map<string, CsvBatchSummary>();
  const todayKey = getLocalDateKey(new Date().toISOString());

  leads.forEach((lead) => {
    const isCsv = Boolean(lead.batchId) || (lead.source && lead.source !== 'Manual Entry' && lead.source !== 'Referral' && lead.source !== 'Website Form' && lead.source !== 'LinkedIn' && lead.source !== 'Direct Pitch' && lead.source !== 'Cold Call');
    if (!lead.batchId && !isCsv) return;

    const uploadedAt = lead.uploadedAt || lead.createdAt;
    const dateKey = getLocalDateKey(uploadedAt);
    const batchId = lead.batchId || `legacy-${dateKey}-${lead.source || 'csv'}`;
    const batchName = lead.batchName || (lead.source && lead.source !== 'CSV Upload' ? lead.source : `CSV Batch (${formatLocalDateLabel(dateKey)})`);

    const existing = map.get(batchId) || {
      batchId,
      batchName,
      uploadedAt,
      isToday: dateKey === todayKey,
      total: 0,
      contacted: 0,
      pending: 0,
      interested: 0
    };

    existing.total += 1;
    if (lead.status === 'pending') existing.pending += 1;
    else existing.contacted += 1;
    if (lead.status === 'interested' || lead.status === 'converted') existing.interested += 1;

    map.set(batchId, existing);
  });

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
}

/** Parse entire CSV text content with smart column inference & duplicate detection */
export function parseLeadsCsv(
  csvText: string,
  fileName: string = 'CSV Upload',
  existingLeads: Lead[] = []
): CsvImportResult {
  const nowIso = new Date().toISOString();
  const batchId = `batch-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const clean = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = clean.split('\n').filter(l => l.trim().length > 0);

  if (lines.length === 0) {
    return { newLeads: [], duplicateCount: 0, totalParsed: 0, batchId, batchName: fileName, uploadedAt: nowIso };
  }

  // Determine delimiter
  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';
  const firstCols = parseCsvLine(firstLine, delimiter);
  const headers = firstCols.map(h => h.toLowerCase().trim());

  // Detect if first line is actually data (headerless CSV)
  const firstRowHasPhone = firstCols.some(c => /\d{7,}/.test(c.replace(/[\s\-+()]/g, '')));
  const firstRowHasEmail = firstCols.some(c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim()));
  const isHeaderless = firstRowHasPhone || firstRowHasEmail;

  let nameIdx = -1;
  let phoneIdx = -1;
  let emailIdx = -1;
  let companyIdx = -1;
  let statusIdx = -1;
  let notesIdx = -1;
  let recallIdx = -1;

  if (isHeaderless) {
    // Infer columns from row 0 content
    firstCols.forEach((cell, idx) => {
      const val = cell.trim();
      if (emailIdx === -1 && /@/.test(val)) emailIdx = idx;
      else if (phoneIdx === -1 && /\d{7,}/.test(val.replace(/[\s\-+()]/g, ''))) phoneIdx = idx;
      else if (nameIdx === -1 && val.length > 0) nameIdx = idx;
      else if (companyIdx === -1 && val.length > 0) companyIdx = idx;
    });
    if (nameIdx === -1) nameIdx = 0;
  } else {
    // Header matching (match phone before generic 'contact' steals name)
    phoneIdx = headers.findIndex(
      h => h.includes('phone') || h.includes('mobile') || h.includes('number') || h.includes('tel') || h.includes('whatsapp') || h.includes('mob') || h.includes('cell') || h === 'contact' || h.includes('contact no')
    );
    nameIdx = headers.findIndex(
      (h, idx) => idx !== phoneIdx && (h.includes('name') || h.includes('client') || h.includes('customer') || h.includes('lead') || h.includes('title') || h.includes('shop') || h.includes('business'))
    );
    emailIdx = headers.findIndex(h => h.includes('email') || h.includes('mail'));
    companyIdx = headers.findIndex(
      (h, idx) => idx !== nameIdx && idx !== phoneIdx && (h.includes('company') || h.includes('org') || h.includes('agency') || h.includes('business') || h.includes('category') || h.includes('city') || h.includes('location') || h.includes('industry'))
    );
    statusIdx = headers.findIndex(h => h.includes('status') || h.includes('stage') || h.includes('state'));
    notesIdx = headers.findIndex(h => h.includes('note') || h.includes('remark') || h.includes('comment') || h.includes('detail') || h.includes('desc') || h.includes('info') || h.includes('address'));
    recallIdx = headers.findIndex(h => h.includes('recall') || h.includes('callback') || h.includes('follow') || h.includes('time') || h.includes('date'));

    if (nameIdx === -1) nameIdx = headers.findIndex((_, idx) => idx !== phoneIdx) !== -1 ? headers.findIndex((_, idx) => idx !== phoneIdx) : 0;
    if (phoneIdx === -1 && headers.length > 1) phoneIdx = nameIdx === 0 ? 1 : 0;
  }

  const existingPhones = new Set(
    existingLeads.map(l => normalizePhoneKey(l.phone)).filter(k => k.length >= 7)
  );
  const seenInCsv = new Set<string>();

  const newLeads: Lead[] = [];
  let duplicateCount = 0;
  let totalParsed = 0;

  const startRow = isHeaderless ? 0 : 1;

  for (let i = startRow; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    if (!cols || cols.length === 0 || !cols.some(c => c.length > 0)) continue;

    const name = (cols[nameIdx] || `Lead #${i + 1}`).replace(/^"|"$/g, '').trim();
    const phone = phoneIdx !== -1 && cols[phoneIdx] ? cols[phoneIdx].replace(/^"|"$/g, '').trim() : '';
    const email = emailIdx !== -1 && cols[emailIdx] ? cols[emailIdx].replace(/^"|"$/g, '').trim() : undefined;
    const company = companyIdx !== -1 && cols[companyIdx] ? cols[companyIdx].replace(/^"|"$/g, '').trim() : undefined;
    const statusRaw = statusIdx !== -1 && cols[statusIdx] ? cols[statusIdx] : 'pending';
    const notes = notesIdx !== -1 && cols[notesIdx] ? cols[notesIdx].replace(/^"|"$/g, '').trim() : undefined;
    const recallRaw = recallIdx !== -1 && cols[recallIdx] ? cols[recallIdx].replace(/^"|"$/g, '').trim() : undefined;

    if (!name && !phone) continue;
    totalParsed += 1;

    const phoneKey = normalizePhoneKey(phone);
    if (phoneKey.length >= 7 && (existingPhones.has(phoneKey) || seenInCsv.has(phoneKey))) {
      duplicateCount += 1;
      continue;
    }
    if (phoneKey.length >= 7) seenInCsv.add(phoneKey);

    newLeads.push({
      id: `lead-csv-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
      name: name || 'Unnamed Lead',
      phone: phone || 'No phone provided',
      email: email && email.includes('@') ? email : undefined,
      company: company || undefined,
      status: normalizeStatus(statusRaw),
      notes: notes || undefined,
      recallDate: recallRaw ? formatRecallDate(recallRaw) : undefined,
      activityLog: [createActivityEntry(`Lead imported from ${fileName}`, nowIso)],
      createdAt: nowIso,
      updatedAt: nowIso,
      uploadedAt: nowIso,
      batchId,
      batchName: fileName,
      source: fileName
    });
  }

  return {
    newLeads,
    duplicateCount,
    totalParsed,
    batchId,
    batchName: fileName,
    uploadedAt: nowIso
  };
}

function formatRecallDate(val: string): string | undefined {
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toISOString().slice(0, 16);
    }
  } catch {
    // fallback
  }
  return undefined;
}

/** Export leads to CSV file */
export function exportLeadsToCsv(leads: Lead[], filename = 'executive_plans_leads.csv'): void {
  const headers = ['ID', 'Name', 'Phone', 'Email', 'Company', 'Status', 'Notes', 'Recall Date', 'Source', 'Created At'];
  const rows = leads.map(l => [
    `"${l.id}"`,
    `"${(l.name || '').replace(/"/g, '""')}"`,
    `"${(l.phone || '').replace(/"/g, '""')}"`,
    `"${(l.email || '').replace(/"/g, '""')}"`,
    `"${(l.company || '').replace(/"/g, '""')}"`,
    `"${l.status}"`,
    `"${(l.notes || '').replace(/"/g, '""')}"`,
    `"${l.recallDate || ''}"`,
    `"${l.source || ''}"`,
    `"${l.createdAt || ''}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/** Download sample template CSV */
export function downloadSampleCsv(): void {
  const sample = `Name,Phone,Email,Company,Status,Notes,RecallDate
Aarav Singhania,+91 98290 12345,aarav@singhaniagroup.com,Singhania Real Estate,interested,Interested in complete digital transformation,2026-12-01T15:30
Vikramaditya Rathore,+91 94140 88765,vikram@rajputana.in,Rajputana Resorts,recall,Call back regarding 3D web showcase,2026-11-28T16:00
Rohan Deshmukh,+91 91670 44321,rohan.d@fintechscale.io,FinTechScale,pending,Inbound inquiry for design systems,
Pooja Kashyap,+91 98880 77112,pooja@zenith.com,Zenith Global,converted,Contract signed for bespoke website,
Deepak Sharma,+91 97720 11984,deepak@logistics.co,Sharma Logistics,not_interested,Budget mismatch,`;

  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', 'sample_executive_leads_template.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface RecallTiming {
  status: 'overdue' | 'today' | 'upcoming';
  label: string;
  formattedTime: string;
  diffMinutes: number;
}

export function getRecallTiming(iso?: string): RecallTiming | null {
  if (!iso) return null;
  const target = new Date(iso);
  if (isNaN(target.getTime())) return null;

  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / 60000);

  const isToday = target.toDateString() === now.toDateString();
  const formattedTime = target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formattedDate = target.toLocaleDateString([], { month: 'short', day: 'numeric' });

  if (diffMinutes < 0) {
    const absMin = Math.abs(diffMinutes);
    const hrs = Math.floor(absMin / 60);
    const mins = absMin % 60;
    const timeAgo = hrs > 0 ? `${hrs}h ${mins}m ago` : `${mins}m ago`;
    return {
      status: 'overdue',
      label: `Overdue (${timeAgo})`,
      formattedTime: isToday ? `Today, ${formattedTime}` : `${formattedDate}, ${formattedTime}`,
      diffMinutes
    };
  }

  if (isToday) {
    const hrs = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    const inTime = hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
    return {
      status: 'today',
      label: `Today (${inTime})`,
      formattedTime: `Today at ${formattedTime}`,
      diffMinutes
    };
  }

  return {
    status: 'upcoming',
    label: `${formattedDate}`,
    formattedTime: `${formattedDate} at ${formattedTime}`,
    diffMinutes
  };
}

export function generateWhatsAppUrl(
  phone: string,
  leadName: string,
  template: 'recall' | 'intro' | 'proposal',
  recallTime?: string
): string {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  let message = '';

  if (template === 'recall') {
    message = `Hi ${leadName}, this is from Executive Plans. I am following up on our scheduled re-call${
      recallTime ? ` for ${recallTime}` : ''
    } regarding your project. Is now a convenient time to connect?`;
  } else if (template === 'intro') {
    message = `Hi ${leadName}, thank you for connecting with Executive Plans. We specialize in high-end bespoke web architectures and digital applications. Would love to explore how we can support your growth.`;
  } else {
    message = `Hi ${leadName}, we have prepared the custom project roadmap and milestones for your requirements at Executive Plans. Let me know when you are free for a brief walk-through!`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/** Compress uploaded package flyer/quote image safely for localStorage persistence */
export function compressPackageImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

