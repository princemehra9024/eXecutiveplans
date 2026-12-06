import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'executive-plans.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    alternateContacts TEXT,
    email TEXT,
    company TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    priority TEXT,
    services TEXT,
    packageName TEXT,
    budget TEXT,
    packageImage TEXT,
    notes TEXT,
    recallDate TEXT,
    recallNote TEXT,
    activityLog TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    source TEXT,
    batchId TEXT,
    batchName TEXT,
    uploadedAt TEXT
  );

  CREATE TABLE IF NOT EXISTS demos (
    id TEXT PRIMARY KEY,
    num TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    industry TEXT NOT NULL,
    mode TEXT NOT NULL,
    url TEXT,
    displayUrl TEXT NOT NULL,
    accent TEXT NOT NULL,
    image TEXT NOT NULL,
    desc TEXT NOT NULL,
    tags TEXT NOT NULL,
    highlight TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    org TEXT,
    budget TEXT,
    message TEXT NOT NULL,
    emailSent INTEGER NOT NULL DEFAULT 0,
    leadId TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    createdAt TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  );
`);

function getInitialSampleLeads() {
  const now = Date.now();
  return [
    {
      id: 'lead-1',
      name: 'Aarav Singhania',
      phone: '+91 98290 12345',
      email: 'aarav@singhaniagroup.com',
      company: 'Singhania Real Estate & Infra',
      status: 'interested',
      notes: 'Very interested in redesigning luxury web portal. High budget enterprise project.',
      recallDate: new Date(now + 2 * 3600 * 1000).toISOString().slice(0, 16),
      recallNote: 'Call back after board meeting to confirm proposal milestones.',
      createdAt: new Date(now - 86400000 * 2).toISOString(),
      updatedAt: new Date(now - 3600000 * 4).toISOString(),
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
      recallDate: new Date(now + 24 * 3600 * 1000).toISOString().slice(0, 16),
      recallNote: 'Wants quotation review on Zoom at 4:30 PM.',
      createdAt: new Date(now - 86400000 * 3).toISOString(),
      updatedAt: new Date(now - 7200000).toISOString(),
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
      createdAt: new Date(now - 3600000 * 5).toISOString(),
      updatedAt: new Date(now - 3600000 * 5).toISOString(),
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
      createdAt: new Date(now - 86400000 * 7).toISOString(),
      updatedAt: new Date(now - 86400000).toISOString(),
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
      createdAt: new Date(now - 86400000 * 5).toISOString(),
      updatedAt: new Date(now - 86400000 * 2).toISOString(),
      source: 'Cold Call'
    }
  ];
}

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function normalizePhoneKey(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function rowToLead(row) {
  const lead = {
    id: row.id,
    name: row.name,
    phone: row.phone,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
  if (row.alternateContacts) lead.alternateContacts = parseJsonSafe(row.alternateContacts, []);
  if (row.email) lead.email = row.email;
  if (row.company) lead.company = row.company;
  if (row.priority) lead.priority = row.priority;
  if (row.services) lead.services = parseJsonSafe(row.services, []);
  if (row.packageName) lead.packageName = row.packageName;
  if (row.budget) lead.budget = row.budget;
  if (row.packageImage) lead.packageImage = row.packageImage;
  if (row.notes) lead.notes = row.notes;
  if (row.recallDate) lead.recallDate = row.recallDate;
  if (row.recallNote) lead.recallNote = row.recallNote;
  if (row.activityLog) lead.activityLog = parseJsonSafe(row.activityLog, []);
  if (row.source) lead.source = row.source;
  if (row.batchId) lead.batchId = row.batchId;
  if (row.batchName) lead.batchName = row.batchName;
  if (row.uploadedAt) lead.uploadedAt = row.uploadedAt;
  return lead;
}

const insertLeadStmt = db.prepare(`
  INSERT OR REPLACE INTO leads (
    id, name, phone, alternateContacts, email, company, status, priority,
    services, packageName, budget, packageImage, notes, recallDate, recallNote,
    activityLog, createdAt, updatedAt, source, batchId, batchName, uploadedAt
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

function writeLeadRow(lead) {
  const nowIso = new Date().toISOString();
  insertLeadStmt.run(
    lead.id,
    lead.name || 'Unnamed Contact',
    lead.phone || '',
    lead.alternateContacts ? JSON.stringify(lead.alternateContacts) : null,
    lead.email ?? null,
    lead.company ?? null,
    lead.status || 'pending',
    lead.priority ?? null,
    lead.services ? JSON.stringify(lead.services) : null,
    lead.packageName ?? null,
    lead.budget ?? null,
    lead.packageImage ?? null,
    lead.notes ?? null,
    lead.recallDate ?? null,
    lead.recallNote ?? null,
    lead.activityLog ? JSON.stringify(lead.activityLog) : null,
    lead.createdAt || nowIso,
    lead.updatedAt || nowIso,
    lead.source ?? null,
    lead.batchId ?? null,
    lead.batchName ?? null,
    lead.uploadedAt ?? null
  );
}

function seedOnce() {
  const alreadySeeded = db
    .prepare("SELECT value FROM meta WHERE key = 'seeded_initial_leads'")
    .get();
  if (alreadySeeded) return;

  const { count } = db.prepare('SELECT COUNT(*) as count FROM leads').get();
  if (count === 0) {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const lead of getInitialSampleLeads()) {
        writeLeadRow(lead);
      }
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_initial_leads', '1')").run();
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } else {
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_initial_leads', '1')").run();
  }
}

seedOnce();

/* ─── AUTH SESSION HELPERS ──────────────────────────────────────────────────── */

export function createSession() {
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expiresAt < ?').run(new Date(now).toISOString());
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + 30 * 86400 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, createdAt, expiresAt) VALUES (?, ?, ?)').run(
    token,
    createdAt,
    expiresAt
  );
  return { token, expiresAt };
}

export function verifySession(token) {
  if (!token) return false;
  const row = db.prepare('SELECT token, expiresAt FROM sessions WHERE token = ?').get(token);
  if (!row) return false;
  if (row.expiresAt < new Date().toISOString()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return false;
  }
  return true;
}

export function revokeSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

/* ─── LEADS CRUD & SYNC HELPERS ─────────────────────────────────────────────── */

export function listLeads() {
  const rows = db.prepare('SELECT * FROM leads ORDER BY createdAt DESC').all();
  return rows.map(rowToLead);
}

export function getLeadById(id) {
  const row = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
  return row ? rowToLead(row) : null;
}

export function upsertLead(lead) {
  writeLeadRow(lead);
  return getLeadById(lead.id);
}

export function updateLeadPartial(id, updates) {
  const existing = getLeadById(id);
  if (!existing) return null;
  const merged = {
    ...existing,
    ...updates,
    id,
    updatedAt: updates.updatedAt || new Date().toISOString()
  };
  writeLeadRow(merged);
  return getLeadById(id);
}

export function importLeadsBatch(incomingLeads) {
  const existingRows = db.prepare('SELECT id, phone FROM leads').all();
  const existingIds = new Set(existingRows.map((r) => r.id));
  const existingPhones = new Set(existingRows.map((r) => normalizePhoneKey(r.phone)).filter(Boolean));

  const inserted = [];
  let duplicateCount = 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const lead of incomingLeads) {
      if (!lead || !lead.id) continue;
      const phoneKey = normalizePhoneKey(lead.phone);
      if (existingIds.has(lead.id) || (phoneKey && existingPhones.has(phoneKey))) {
        duplicateCount += 1;
        continue;
      }
      writeLeadRow(lead);
      existingIds.add(lead.id);
      if (phoneKey) existingPhones.add(phoneKey);
      inserted.push(getLeadById(lead.id));
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { inserted, duplicateCount, leads: listLeads() };
}

export function bulkUpdateLeadStatus(ids, status, statusLabel) {
  if (!Array.isArray(ids) || ids.length === 0) return listLeads();
  const nowIso = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const id of ids) {
      const existing = getLeadById(id);
      if (!existing) continue;
      const logEntry = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action: `Bulk update: Status changed to ${statusLabel || status}`,
        timestamp: nowIso
      };
      writeLeadRow({
        ...existing,
        status,
        activityLog: [logEntry, ...(existing.activityLog || [])],
        updatedAt: nowIso
      });
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return listLeads();
}

export function deleteLeadById(id) {
  const res = db.prepare('DELETE FROM leads WHERE id = ?').run(id);
  return res.changes > 0;
}

export function bulkDeleteLeads(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return 0;
  let removed = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    const stmt = db.prepare('DELETE FROM leads WHERE id = ?');
    for (const id of ids) {
      removed += stmt.run(id).changes;
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return removed;
}

export function deleteLeadsByBatch(batchId) {
  const rows = db.prepare('SELECT id, batchId, uploadedAt, createdAt, source FROM leads').all();
  const idsToRemove = [];
  for (const r of rows) {
    const uploadedAt = r.uploadedAt || r.createdAt;
    const d = new Date(uploadedAt);
    const pad = (n) => String(n).padStart(2, '0');
    const dateKey = Number.isNaN(d.getTime())
      ? ''
      : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const derived = r.batchId || `legacy-${dateKey}-${r.source || 'csv'}`;
    if (r.batchId === batchId || derived === batchId) {
      idsToRemove.push(r.id);
    }
  }
  return bulkDeleteLeads(idsToRemove);
}

export function clearAllLeads() {
  db.prepare('DELETE FROM leads').run();
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_initial_leads', '1')").run();
}

export function restoreSampleLeads() {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM leads').run();
    for (const lead of getInitialSampleLeads()) {
      writeLeadRow(lead);
    }
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_initial_leads', '1')").run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return listLeads();
}

/* ─── CONTACT INQUIRY + AUTO CRM LEAD CREATION ──────────────────────────────── */

export function saveContactInquiryAndLead({ name, email, org, budget, message, emailSent }) {
  const nowIso = new Date().toISOString();
  const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const leadId = `lead-web-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  db.exec('BEGIN IMMEDIATE');
  try {
    writeLeadRow({
      id: leadId,
      name,
      phone: '',
      email,
      company: org || undefined,
      budget: budget || undefined,
      status: 'pending',
      priority: 'high',
      notes: message,
      activityLog: [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          action: 'Submitted contact form on Executive Plans website',
          timestamp: nowIso
        }
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
      uploadedAt: nowIso,
      source: 'Website Form'
    });

    db.prepare(
      `INSERT INTO inquiries (id, name, email, org, budget, message, emailSent, leadId, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(inquiryId, name, email, org || null, budget || null, message, emailSent ? 1 : 0, leadId, nowIso);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { inquiryId, leadId };
}

/* ─── CUSTOM WEBSITE DEMOS ──────────────────────────────────────────────────── */

export function listCustomDemos() {
  const rows = db.prepare('SELECT * FROM demos ORDER BY createdAt DESC').all();
  return rows.map((r) => ({
    id: r.id,
    num: r.num,
    title: r.title,
    subtitle: r.subtitle,
    industry: r.industry,
    mode: r.mode,
    url: r.url || undefined,
    displayUrl: r.displayUrl,
    accent: r.accent,
    image: r.image,
    desc: r.desc,
    tags: parseJsonSafe(r.tags, []),
    highlight: r.highlight
  }));
}

export function upsertCustomDemo(demo) {
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT OR REPLACE INTO demos
     (id, num, title, subtitle, industry, mode, url, displayUrl, accent, image, desc, tags, highlight, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    demo.id,
    demo.num || '16',
    demo.title,
    demo.subtitle || `${demo.industry} Website`,
    demo.industry,
    demo.mode || 'live-url',
    demo.url || null,
    demo.displayUrl,
    demo.accent || '#00D6A0',
    demo.image || '',
    demo.desc || '',
    JSON.stringify(demo.tags || []),
    demo.highlight || 'Live Site',
    nowIso
  );
  return demo;
}

export function deleteCustomDemo(id) {
  const res = db.prepare('DELETE FROM demos WHERE id = ?').run(id);
  return res.changes > 0;
}

export function getHealthSummary() {
  const leadsCount = db.prepare('SELECT COUNT(*) as c FROM leads').get().c;
  const customDemosCount = db.prepare('SELECT COUNT(*) as c FROM demos').get().c;
  const inquiriesCount = db.prepare('SELECT COUNT(*) as c FROM inquiries').get().c;
  return {
    databasePath: 'data/executive-plans.sqlite',
    leadsCount,
    customDemosCount,
    inquiriesCount
  };
}

