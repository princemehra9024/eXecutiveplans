import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Phone,
  MessageCircle,
  Mail,
  Copy,
  Check,
  Building,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Star,
  Plus,
  History,
  MessageSquarePlus,
  Eye,
  ArrowRightCircle
} from 'lucide-react';
import { Lead, LeadActivity, LeadStatus } from '../types/lead';
import StatusSelectMenu from './StatusSelectMenu';
import {
  generateWhatsAppUrl,
  getRecallTiming,
  isUploadedToday,
  toLocalDateTimeValue
} from '../utils/leadCsv';

interface LeadDetailsDrawerProps {
  lead: Lead;
  totalInView: number;
  currentIndex: number;
  onStepLead: (delta: -1 | 1) => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (id: string, s: LeadStatus) => void;
  onScheduleRecall: () => void;
  onWhatsApp: () => void;
  onQuickUpdate: (id: string, updates: Partial<Lead>, actionLogText?: string) => void;
  onPreviewImage: (src: string) => void;
}

function getTimelineEventMeta(action: string) {
  const lower = action.toLowerCase();
  if (lower.includes('import') || lower.includes('csv') || lower.includes('created')) {
    return {
      icon: <FileSpreadsheet className="w-3 h-3 text-[var(--crm-accent)]" />,
      ring: 'border-[var(--crm-accent)]/40 bg-[var(--crm-accent)]/10'
    };
  }
  if (lower.includes('call') || lower.includes('dial') || lower.includes('answer')) {
    return {
      icon: <Phone className="w-3 h-3 text-[#3995FF]" />,
      ring: 'border-[#3995FF]/40 bg-[#3995FF]/10'
    };
  }
  if (lower.includes('re-call') || lower.includes('callback') || lower.includes('schedule')) {
    return {
      icon: <Calendar className="w-3 h-3 text-[#F5B51B]" />,
      ring: 'border-[#F5B51B]/40 bg-[#F5B51B]/10'
    };
  }
  if (lower.includes('note') || lower.includes('whatsapp') || lower.includes('quote')) {
    return {
      icon: <MessageSquarePlus className="w-3 h-3 text-purple-400" />,
      ring: 'border-purple-500/40 bg-purple-500/10'
    };
  }
  return {
    icon: <ArrowRightCircle className="w-3 h-3 text-[var(--crm-accent)]" />,
    ring: 'border-[var(--crm-border-strong)] bg-[var(--crm-surface-elevated)]'
  };
}

export default function LeadDetailsDrawer({
  lead,
  totalInView,
  currentIndex,
  onStepLead,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onScheduleRecall,
  onWhatsApp,
  onQuickUpdate,
  onPreviewImage
}: LeadDetailsDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    setCopied(false);
    setNoteDraft('');
  }, [lead.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
  const recallTiming = getRecallTiming(lead.recallDate);
  const uploadedToday = isUploadedToday(lead);

  const initials = lead.name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const uploadDt = new Date(lead.uploadedAt || lead.createdAt);

  const handleCopy = () => {
    if (!lead.phone) return;
    if (navigator.clipboard) navigator.clipboard.writeText(lead.phone).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    const updatedNotes = lead.notes ? `${lead.notes}\n• ${trimmed}` : trimmed;
    onQuickUpdate(lead.id, { notes: updatedNotes }, `Notes added: ${trimmed.slice(0, 80)}`);
    setNoteDraft('');
  };

  const handleQuickRecallHours = (hours: number, label: string) => {
    const d = new Date(Date.now() + hours * 3600 * 1000);
    onQuickUpdate(
      lead.id,
      { status: 'recall', recallDate: toLocalDateTimeValue(d) },
      `Callback scheduled (${label})`
    );
  };

  const handleTomorrow11Am = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
    onQuickUpdate(
      lead.id,
      { status: 'recall', recallDate: toLocalDateTimeValue(d) },
      'Callback scheduled (Tomorrow 11:00 AM)'
    );
  };

  // Merge stored activity entries with baseline import milestone
  const timelineItems: LeadActivity[] = [
    ...(lead.activityLog || []),
    ...(!(lead.activityLog || []).some((a) => a.action.toLowerCase().includes('import'))
      ? [
          {
            id: `origin-${lead.id}`,
            action: `Lead imported${lead.batchName ? ` from ${lead.batchName}` : lead.source ? ` via ${lead.source}` : ''}`,
            timestamp: lead.uploadedAt || lead.createdAt
          }
        ]
      : [])
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-[2px]"
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[500px] md:w-[560px] h-full bg-[var(--crm-bg)] border-l border-[var(--crm-border)] text-[var(--crm-text)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* ── DRAWER TOP ACTION BAR ── */}
        <div className="px-5 py-3.5 border-b border-[var(--crm-border)] bg-[var(--crm-surface)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-[var(--crm-border)] bg-[var(--crm-surface-elevated)] p-0.5">
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={() => onStepLead(-1)}
                className="p-1 rounded hover:bg-[var(--crm-bg)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] disabled:opacity-30 cursor-pointer"
                title="Previous Lead"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono text-[10px] text-[var(--crm-muted)]">
                {currentIndex >= 0 ? `${currentIndex + 1} / ${totalInView}` : `${totalInView}`}
              </span>
              <button
                type="button"
                disabled={currentIndex < 0 || currentIndex >= totalInView - 1}
                onClick={() => onStepLead(1)}
                className="p-1 rounded hover:bg-[var(--crm-bg)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] disabled:opacity-30 cursor-pointer"
                title="Next Lead"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-widest text-[var(--crm-muted)]">
              Lead Inspector
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onQuickUpdate(
                  lead.id,
                  { priority: lead.priority === 'high' ? 'medium' : 'high' },
                  lead.priority === 'high' ? 'Cleared high priority' : 'Marked high priority'
                )
              }
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                lead.priority === 'high'
                  ? 'bg-[#F5B51B]/15 border-[#F5B51B]/40 text-[#F5B51B]'
                  : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
              }`}
              title="Toggle High Priority"
            >
              <Star className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="px-3 py-1.5 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-xs font-body font-semibold text-[var(--crm-text)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
              <span>Edit Lead</span>
            </button>

            <button
              type="button"
              onClick={onDelete}
              className="p-2 rounded-lg bg-[var(--crm-surface-elevated)] hover:bg-red-500/15 border border-[var(--crm-border)] hover:border-red-500/40 text-[var(--crm-muted)] hover:text-red-400 transition-colors cursor-pointer"
              title="Delete Lead"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors cursor-pointer ml-1"
              title="Close Drawer (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── DRAWER BODY ── */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 flex flex-col gap-5">
          {/* Contact Header Identity */}
          <div className="flex flex-col gap-4 pb-5 border-b border-[var(--crm-border)]">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border-strong)] flex items-center justify-center font-display font-bold text-sm text-[var(--crm-text)] shrink-0">
                {initials || 'EX'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-lg md:text-xl font-bold tracking-tight text-[var(--crm-text)]">
                    {lead.name}
                  </h2>
                  {uploadedToday && (
                    <span className="px-2 py-0.5 rounded-md bg-[var(--crm-accent)]/12 border border-[var(--crm-accent)]/30 text-[var(--crm-accent)] font-mono text-[10px] font-semibold uppercase">
                      Today CSV
                    </span>
                  )}
                </div>

                {lead.company && (
                  <p className="font-body text-xs md:text-sm text-[var(--crm-muted)] flex items-center gap-1.5 mt-1">
                    <Building className="w-3.5 h-3.5 shrink-0" />
                    <span>{lead.company}</span>
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <StatusSelectMenu
                    status={lead.status}
                    onChange={(s) => onStatusChange(lead.id, s)}
                    onScheduleRecall={onScheduleRecall}
                    hasRecallDate={!!lead.recallDate}
                  />
                  <span className="font-mono text-[11px] text-[var(--crm-muted)]">
                    Updated {new Date(lead.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Channels Card */}
          <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)]">
                Contact Information
              </span>
              <span className="font-mono text-[10px] text-[var(--crm-muted)]">Primary & Channels</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-sm font-semibold text-[var(--crm-text)]">
                    {lead.phone}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-1 rounded hover:bg-[var(--crm-surface-elevated)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                    title="Copy Phone Number"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                {lead.email && (
                  <a
                    href={`mailto:${lead.email}`}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--crm-muted)] hover:text-[#3995FF] mt-1 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{lead.email}</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`tel:${lead.phone}`}
                  onClick={() =>
                    onQuickUpdate(lead.id, {}, `Call attempted to ${lead.phone}`)
                  }
                  className="px-3.5 py-2 rounded-xl bg-[var(--crm-accent)] hover:brightness-110 text-[#080808] font-body text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                {cleanPhone && (
                  <button
                    type="button"
                    onClick={onWhatsApp}
                    className="px-3.5 py-2 rounded-xl bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-[var(--crm-accent)] font-body text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                )}
              </div>
            </div>

            {/* Alternate Numbers */}
            {lead.alternateContacts && lead.alternateContacts.length > 0 && (
              <div className="pt-3 border-t border-[var(--crm-border)] flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--crm-muted)]">
                  Additional Numbers ({lead.alternateContacts.length})
                </span>
                {lead.alternateContacts.map((alt) => (
                  <div
                    key={alt.id}
                    className="px-3 py-2 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--crm-text)] truncate">
                        {alt.name || 'Alternate Contact'}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--crm-muted)]">{alt.phone}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={`tel:${alt.phone}`}
                        onClick={() =>
                          onQuickUpdate(lead.id, {}, `Call attempted to ${alt.name || alt.phone}`)
                        }
                        className="p-1.5 rounded-lg bg-[var(--crm-accent)]/10 hover:bg-[var(--crm-accent)] text-[var(--crm-accent)] hover:text-[#080808] transition-colors"
                        title={`Call ${alt.phone}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={generateWhatsAppUrl(
                          alt.phone,
                          alt.name || lead.name,
                          lead.status === 'recall' ? 'recall' : lead.status === 'interested' ? 'proposal' : 'intro',
                          recallTiming?.formattedTime
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-[var(--crm-bg)] border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] transition-colors"
                        title={`WhatsApp ${alt.phone}`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Source & CSV Provenance + Business Scope */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)] mb-2">
                Source & Import Info
              </span>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--crm-text)] mb-1">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--crm-accent)] shrink-0" />
                <span className="truncate">{lead.batchName || lead.source || 'Manual Entry'}</span>
              </div>
              <p className="font-mono text-[11px] text-[var(--crm-muted)]">
                {uploadDt.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at{' '}
                {uploadDt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)]">
                  Scope & Package
                </span>
                <button
                  type="button"
                  onClick={onEdit}
                  className="font-mono text-[10px] text-[var(--crm-accent)] hover:underline cursor-pointer"
                >
                  Configure
                </button>
              </div>

              {lead.services?.length || lead.budget || lead.packageName ? (
                <div className="flex flex-col gap-1.5">
                  {lead.budget && (
                    <span className="font-mono text-xs font-semibold text-[var(--crm-accent)]">
                      {lead.packageName ? `${lead.packageName}: ` : ''}
                      {lead.budget}
                    </span>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {lead.services?.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] font-mono text-[10px] text-[var(--crm-text)]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--crm-muted)]">No project scope or budget tagged yet.</p>
              )}
            </div>
          </div>

          {/* Package Reference Image (if uploaded) */}
          {lead.packageImage && (
            <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)] mb-2">
                Attached Package Quotation Image
              </span>
              <button
                type="button"
                onClick={() => onPreviewImage(lead.packageImage!)}
                className="relative group w-full h-36 rounded-xl overflow-hidden border border-[var(--crm-border)] hover:border-[var(--crm-accent)]/50 cursor-zoom-in block"
              >
                <img
                  src={lead.packageImage}
                  alt="Attached Package"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-mono font-semibold">
                  <Eye className="w-4 h-4" />
                  <span>Open Fullscreen Lightbox</span>
                </span>
              </button>
            </div>
          )}

          {/* Follow-Up Schedule Card */}
          <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)]">
                Follow-Up Callback Schedule
              </span>
              <button
                type="button"
                onClick={onScheduleRecall}
                className="font-mono text-[10px] text-[#3995FF] hover:underline cursor-pointer"
              >
                Open Scheduler
              </button>
            </div>

            {recallTiming ? (
              <div
                className={`p-3 rounded-lg border mb-3 flex items-center justify-between gap-2 ${
                  recallTiming.status === 'overdue'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : recallTiming.status === 'today'
                    ? 'bg-[#F5B51B]/10 border-[#F5B51B]/30 text-[#F5B51B]'
                    : 'bg-[#3995FF]/10 border-[#3995FF]/30 text-[#3995FF]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{recallTiming.formattedTime}</span>
                  </div>
                  {lead.recallNote && (
                    <p className="font-body text-xs opacity-85 mt-1">{lead.recallNote}</p>
                  )}
                </div>
                <span className="font-mono text-[10px] uppercase shrink-0">{recallTiming.label}</span>
              </div>
            ) : (
              <p className="text-xs text-[var(--crm-muted)] mb-3">
                No follow-up callback scheduled. Use a quick preset below:
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickRecallHours(1, '+1 Hour')}
                className="px-2.5 py-1 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[#3995FF]/50 border border-[var(--crm-border)] font-mono text-[11px] text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
              >
                +1 Hour
              </button>
              <button
                type="button"
                onClick={() => handleQuickRecallHours(2, '+2 Hours')}
                className="px-2.5 py-1 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[#3995FF]/50 border border-[var(--crm-border)] font-mono text-[11px] text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
              >
                +2 Hours
              </button>
              <button
                type="button"
                onClick={handleTomorrow11Am}
                className="px-2.5 py-1 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[#3995FF]/50 border border-[var(--crm-border)] font-mono text-[11px] text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
              >
                Tomorrow 11 AM
              </button>
              <button
                type="button"
                onClick={onScheduleRecall}
                className="px-2.5 py-1 rounded-lg bg-[#3995FF]/10 hover:bg-[#3995FF]/20 border border-[#3995FF]/30 font-mono text-[11px] text-[#3995FF] cursor-pointer"
              >
                Custom Time
              </button>
            </div>
          </div>

          {/* Notes & Inline Quick Note Composer */}
          <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)] mb-2">
              Notes & Requirements
            </span>

            {lead.notes ? (
              <div className="p-3 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-xs font-body text-[var(--crm-text)] whitespace-pre-line leading-relaxed mb-3">
                {lead.notes}
              </div>
            ) : (
              <p className="text-xs text-[var(--crm-muted)] mb-3">
                No notes recorded yet. Add call remarks below.
              </p>
            )}

            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add a quick note to lead & timeline..."
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] focus:border-[var(--crm-accent)] text-xs text-[var(--crm-text)] placeholder-[var(--crm-muted)] outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={!noteDraft.trim()}
                className="px-3 py-2 rounded-lg bg-[var(--crm-accent)] hover:brightness-110 disabled:opacity-40 text-[#080808] font-mono text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note</span>
              </button>
            </form>
          </div>

          {/* Vertical Activity Timeline */}
          <div className="rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
                <span>Activity Timeline</span>
              </span>
              <span className="font-mono text-[10px] text-[var(--crm-muted)]">
                {timelineItems.length} event{timelineItems.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="relative pl-4 border-l border-[var(--crm-border)] flex flex-col gap-3.5">
              {timelineItems.map((act) => {
                const meta = getTimelineEventMeta(act.action);
                return (
                  <div key={act.id} className="relative flex items-start justify-between gap-3">
                    <span
                      className={`absolute -left-[27px] top-0.5 w-5 h-5 rounded-full border flex items-center justify-center ${meta.ring}`}
                    >
                      {meta.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-body font-medium text-[var(--crm-text)] leading-snug">
                        {act.action}
                      </p>
                      <span className="font-mono text-[10px] text-[var(--crm-muted)]">
                        {new Date(act.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.aside>
    </div>
  );
}

