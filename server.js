import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Resend } from 'resend';
import {
  bulkDeleteLeads,
  bulkUpdateLeadStatus,
  clearAllLeads,
  createSession,
  deleteCustomDemo,
  deleteLeadById,
  deleteLeadsByBatch,
  getHealthSummary,
  importLeadsBatch,
  listCustomDemos,
  listLeads,
  restoreSampleLeads,
  revokeSession,
  saveContactInquiryAndLead,
  updateLeadPartial,
  upsertCustomDemo,
  upsertLead,
  verifySession
} from './server/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const MASTER_PASSCODE = process.env.CRM_PASSCODE || 'piyuuu27';

// Allow requests from the Vite dev server and production origin
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  ...(process.env.SITE_ORIGIN ? [process.env.SITE_ORIGIN] : [])
];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '5mb' }));

function timingSafeMatch(input, expected) {
  const hashA = crypto.createHash('sha256').update(String(input)).digest();
  const hashB = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function requireCrmAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!verifySession(token)) {
    return res.status(401).json({ error: 'Unauthorized. Please unlock Executive Leads CRM.' });
  }
  req.crmToken = token;
  next();
}

// ── Health check ────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  try {
    const summary = getHealthSummary();
    res.json({
      status: 'ok',
      engine: 'sqlite',
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      firebaseConfigured: Boolean(process.env.VITE_FIREBASE_PROJECT_ID),
      rtdbConfigured: Boolean(process.env.VITE_FIREBASE_DATABASE_URL),
      rtdbUrl: process.env.VITE_FIREBASE_DATABASE_URL || null,
      ...summary
    });
  } catch (err) {
    console.error('[/api/health]', err);
    res.status(500).json({ status: 'error', error: 'Database health check failed' });
  }
});

// ── Auth Routes ─────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const passcode = String(req.body?.passcode || '').trim();
  if (!passcode || !timingSafeMatch(passcode, MASTER_PASSCODE)) {
    return res.status(401).json({ ok: false, error: 'Invalid executive passcode.' });
  }
  const session = createSession();
  return res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
});

app.get('/api/auth/session', (req, res) => {
  const valid = verifySession(extractBearerToken(req));
  if (!valid) {
    return res.status(401).json({ authenticated: false });
  }
  return res.json({ authenticated: true });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  revokeSession(token);
  return res.json({ ok: true });
});

// ── CRM Leads Routes (Protected) ────────────────────────────────────────────
app.get('/api/leads', requireCrmAuth, (_req, res) => {
  return res.json({ leads: listLeads() });
});

app.post('/api/leads', requireCrmAuth, (req, res) => {
  const payload = req.body;
  if (!payload || !payload.name) {
    return res.status(400).json({ error: 'Lead name is required.' });
  }
  const lead = upsertLead({
    ...payload,
    id: payload.id || `lead-man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  });
  return res.status(201).json({ lead });
});

app.post('/api/leads/import', requireCrmAuth, (req, res) => {
  const leads = Array.isArray(req.body?.leads) ? req.body.leads : [];
  if (leads.length === 0) {
    return res.status(400).json({ error: 'No leads supplied to import.' });
  }
  const result = importLeadsBatch(leads);
  return res.status(201).json(result);
});

app.post('/api/leads/sync', requireCrmAuth, (req, res) => {
  const incoming = Array.isArray(req.body?.leads) ? req.body.leads : [];
  if (incoming.length === 0) {
    return res.json({ leads: listLeads(), imported: 0 });
  }
  const result = importLeadsBatch(incoming);
  return res.json({ leads: result.leads, imported: result.inserted.length });
});

app.post('/api/leads/restore', requireCrmAuth, (_req, res) => {
  const leads = restoreSampleLeads();
  return res.json({ leads });
});

app.patch('/api/leads/bulk-status', requireCrmAuth, (req, res) => {
  const { ids, status, statusLabel } = req.body || {};
  if (!Array.isArray(ids) || !status) {
    return res.status(400).json({ error: 'ids array and status are required.' });
  }
  const leads = bulkUpdateLeadStatus(ids, status, statusLabel);
  return res.json({ leads });
});

app.patch('/api/leads/:id', requireCrmAuth, (req, res) => {
  const updated = updateLeadPartial(req.params.id, req.body || {});
  if (!updated) {
    return res.status(404).json({ error: 'Lead not found.' });
  }
  return res.json({ lead: updated });
});

app.delete('/api/leads/all', requireCrmAuth, (_req, res) => {
  clearAllLeads();
  return res.json({ ok: true, leads: [] });
});

app.delete('/api/leads/bulk', requireCrmAuth, (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const deleted = bulkDeleteLeads(ids);
  return res.json({ ok: true, deleted });
});

app.delete('/api/leads/batch/:batchId', requireCrmAuth, (req, res) => {
  const deleted = deleteLeadsByBatch(req.params.batchId);
  return res.json({ ok: true, deleted });
});

app.delete('/api/leads/:id', requireCrmAuth, (req, res) => {
  const deleted = deleteLeadById(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Lead not found.' });
  }
  return res.json({ ok: true });
});

// ── Custom Website Demos Routes ─────────────────────────────────────────────
app.get('/api/demos', (_req, res) => {
  return res.json({ demos: listCustomDemos() });
});

app.post('/api/demos', (req, res) => {
  const demo = req.body;
  if (!demo || !demo.id || !demo.title) {
    return res.status(400).json({ error: 'Demo id and title are required.' });
  }
  return res.status(201).json({ demo: upsertCustomDemo(demo) });
});

app.delete('/api/demos/:id', (req, res) => {
  const deleted = deleteCustomDemo(req.params.id);
  return res.json({ ok: true, deleted });
});

// ── Contact form endpoint (Email + Auto-Save Lead in SQLite) ────────────────
app.post('/api/contact', async (req, res) => {
  const { name, email, message, company, org, budget } = req.body || {};

  // Honeypot spam check — "company" is hidden from real users via CSS/aria
  if (company) {
    return res.json({ ok: true });
  }

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  let emailSent = false;
  if (resend && process.env.RESEND_API_KEY) {
    try {
      await resend.emails.send({
        from: 'Executive Plans <onboarding@resend.dev>',
        to: process.env.CONTACT_TO_EMAIL || 'executiveplans.in@gmail.com',
        subject: `New lead: ${name}`,
        replyTo: email,
        text: `Name: ${name}\nEmail: ${email}${org ? `\nCompany: ${org}` : ''}${
          budget ? `\nBudget: ${budget}` : ''
        }\n\nMessage:\n${message}`,
        html: `
          <h2>New contact from Executive Plans</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
          ${org ? `<p><strong>Company / Agency:</strong> ${org}</p>` : ''}
          ${budget ? `<p><strong>Budget Range:</strong> ${budget}</p>` : ''}
          <p><strong>Message:</strong></p>
          <blockquote style="border-left:3px solid #00D6A0;padding-left:12px;color:#444">
            ${String(message).replace(/\n/g, '<br>')}
          </blockquote>
        `
      });
      emailSent = true;
    } catch (err) {
      console.error('[/api/contact] Resend warning (lead still saved to DB):', err?.message || err);
    }
  }

  try {
    const saved = saveContactInquiryAndLead({ name, email, org, budget, message, emailSent });
    return res.json({ ok: true, emailSent, ...saved });
  } catch (err) {
    console.error('[/api/contact] DB error:', err);
    return res.status(500).json({ error: 'Failed to save inquiry. Please try again later.' });
  }
});

// ── Production Static Serving Fallback (when dist exists) ─────────────────────
const distDir = path.join(__dirname, 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// ── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.API_PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅  Executive Plans API & SQLite backend running at http://localhost:${PORT}`);
});
