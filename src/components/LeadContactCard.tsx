import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Phone,
  Mail,
  MessageCircle,
  Calendar,
  Clock,
  Trash2,
  Edit3,
  Flame,
  Building,
  Check,
  Copy,
  Eye,
  MoreHorizontal,
  CheckCircle2,
  Star,
  Snowflake
} from 'lucide-react';
import { Lead, LeadStatus } from '../types/lead';
import StatusSelectMenu from './StatusSelectMenu';
import { getRecallTiming, isUploadedToday } from '../utils/leadCsv';

interface LeadContactCardProps {
  key?: React.Key;
  lead: Lead;
  isSelected: boolean;
  onToggleSelect: () => void;
  onInspect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (id: string, s: LeadStatus) => void;
  onScheduleRecall: () => void;
  onWhatsApp: () => void;
  onTogglePriority: () => void;
  onPreviewImage?: (src: string) => void;
}

const STAGE_LEFT_ACCENT: Record<LeadStatus, string> = {
  pending: 'border-l-[#F5B51B]',
  interested: 'border-l-[#00D6A0]',
  recall: 'border-l-[#3995FF]',
  converted: 'border-l-purple-500',
  not_interested: 'border-l-red-500'
};

const STAGE_DOT_HEX: Record<LeadStatus, string> = {
  pending: '#F5B51B',
  interested: '#00D6A0',
  recall: '#3995FF',
  converted: '#A855F7',
  not_interested: '#EF4444'
};

export default function LeadContactCard({
  lead,
  isSelected,
  onToggleSelect,
  onInspect,
  onEdit,
  onDelete,
  onStatusChange,
  onScheduleRecall,
  onWhatsApp,
  onTogglePriority,
  onPreviewImage
}: LeadContactCardProps) {
  const [copied, setCopied] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    if (moreOpen) {
      document.addEventListener('mousedown', handleOutside);
      window.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [moreOpen]);

  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');

  const initials = lead.name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const recallTiming = getRecallTiming(lead.recallDate);
  const uploadedToday = isUploadedToday(lead);
  const created = new Date(lead.uploadedAt || lead.createdAt);
  const uploadDateStr = created.toLocaleDateString([], { month: 'short', day: 'numeric' });
  const uploadTimeStr = created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleCopyPhone = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lead.phone).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      onClick={onInspect}
      className={`group relative w-full rounded-xl border border-l-[3px] transition-all duration-150 cursor-pointer ${
        STAGE_LEFT_ACCENT[lead.status]
      } ${
        isSelected
          ? 'bg-[var(--crm-accent)]/[0.05] border-[var(--crm-accent)]/60 ring-1 ring-[var(--crm-accent)]/25'
          : 'bg-[var(--crm-surface)] border-[var(--crm-border)] hover:bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)]'
      }`}
    >
      <div className="p-4 md:py-3.5 md:px-4 flex flex-col xl:grid xl:grid-cols-[24px_minmax(220px,1.55fr)_minmax(205px,1.15fr)_136px_175px_minmax(150px,1fr)_172px] xl:items-center gap-3.5 xl:gap-3">
        {/* ── SELECTION CHECKBOX ── */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="hidden xl:flex items-center justify-center"
        >
          <button
            type="button"
            onClick={onToggleSelect}
            className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
              isSelected
                ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                : 'border-[var(--crm-border-strong)] hover:border-[var(--crm-accent)] bg-transparent'
            }`}
            title="Select Contact"
          >
            {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
          </button>
        </div>

        {/* ── LEFT SECTION: AVATAR, NAME, SOURCE & UPLOAD DATE/TIME ── */}
        <div className="flex items-start xl:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Mobile Checkbox */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect();
              }}
              className={`xl:hidden w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                  : 'border-[var(--crm-border-strong)]'
              }`}
              title="Select Contact"
            >
              {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
            </button>

            <div className="relative flex-none">
              <div className="w-10 h-10 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] flex items-center justify-center font-display font-bold text-xs text-[var(--crm-text)] group-hover:border-[var(--crm-border-strong)] transition-colors">
                {initials || 'EX'}
              </div>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--crm-surface)]"
                style={{ backgroundColor: STAGE_DOT_HEX[lead.status] }}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-display font-semibold text-sm text-[var(--crm-text)] group-hover:text-[var(--crm-accent)] transition-colors truncate">
                  {lead.name}
                </h3>
                {uploadedToday && (
                  <span className="px-1.5 py-0.2 rounded bg-[var(--crm-accent)]/12 border border-[var(--crm-accent)]/35 text-[var(--crm-accent)] text-[9px] font-mono font-semibold uppercase tracking-wider">
                    Today
                  </span>
                )}
                {lead.priority === 'high' && (
                  <span
                    className="px-1.5 py-0.2 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-[9px] font-mono font-semibold uppercase"
                    title="High Priority Lead"
                  >
                    Priority
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[var(--crm-muted)] truncate flex-wrap">
                {lead.company && (
                  <span className="inline-flex items-center gap-1 text-[var(--crm-text)]/80 font-medium truncate max-w-[140px]">
                    <Building className="w-3 h-3 text-[var(--crm-muted)] shrink-0" />
                    <span className="truncate">{lead.company}</span>
                  </span>
                )}
                {(lead.batchName || lead.source) && (
                  <span className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] border border-[var(--crm-border)] font-mono text-[9px] text-[var(--crm-muted)] truncate max-w-[125px]">
                    {lead.batchName || lead.source}
                  </span>
                )}
                <span className="font-mono text-[10px] text-[var(--crm-muted)] shrink-0">
                  {uploadedToday ? `Today, ${uploadTimeStr}` : `${uploadDateStr}, ${uploadTimeStr}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── MIDDLE SECTION: PHONE, COPY, CALL, WHATSAPP & EMAIL ── */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-between gap-2 min-w-0 py-2 xl:py-0 border-y xl:border-y-0 border-[var(--crm-border)]/70"
        >
          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-1">
              <span className="font-mono text-xs font-semibold text-[var(--crm-text)] truncate">
                {lead.phone}
              </span>
              <button
                type="button"
                onClick={handleCopyPhone}
                className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                  copied
                    ? 'text-[var(--crm-accent)] bg-[var(--crm-accent)]/10'
                    : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:bg-[var(--crm-bg)]'
                }`}
                title={copied ? 'Copied!' : 'Copy Phone Number'}
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
              {lead.alternateContacts && lead.alternateContacts.length > 0 && (
                <button
                  type="button"
                  onClick={onInspect}
                  className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] border border-[var(--crm-border)] text-[9px] font-mono text-[var(--crm-accent)] hover:border-[var(--crm-accent)]/50 cursor-pointer shrink-0"
                  title={`${lead.alternateContacts.length} alternate number(s) — click to view`}
                >
                  +{lead.alternateContacts.length}
                </button>
              )}
            </div>
            {lead.email && (
              <span className="text-[11px] font-body text-[var(--crm-muted)] truncate">
                {lead.email}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <a
              href={`tel:${lead.phone}`}
              className="w-7 h-7 rounded-lg bg-[var(--crm-accent)]/10 hover:bg-[var(--crm-accent)] text-[var(--crm-accent)] hover:text-[#080808] border border-[var(--crm-accent)]/25 flex items-center justify-center transition-colors"
              title="Call Contact"
            >
              <Phone className="w-3.5 h-3.5" />
            </a>
            {cleanPhone && (
              <button
                type="button"
                onClick={onWhatsApp}
                className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] hover:bg-[var(--crm-accent)]/15 text-[var(--crm-muted)] hover:text-[var(--crm-accent)] border border-[var(--crm-border)] flex items-center justify-center transition-colors cursor-pointer"
                title="WhatsApp Follow-Up"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </button>
            )}
            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[#3995FF]/50 text-[var(--crm-muted)] hover:text-[#3995FF] border border-[var(--crm-border)] flex items-center justify-center transition-colors"
                title={`Email ${lead.email}`}
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* ── STATUS & FOLLOW-UP WRAP (STACKED CLEANLY ON MOBILE) ── */}
        <div className="flex flex-wrap items-center justify-between gap-2 xl:contents">
          {/* STATUS DROPDOWN */}
          <div onClick={(e) => e.stopPropagation()} className="flex items-center shrink-0">
            <StatusSelectMenu
              status={lead.status}
              onChange={(s) => onStatusChange(lead.id, s)}
              onScheduleRecall={onScheduleRecall}
              hasRecallDate={!!lead.recallDate}
              compact
            />
          </div>

          {/* FOLLOW-UP SCHEDULE */}
          <div onClick={(e) => e.stopPropagation()} className="flex items-center min-w-0">
            {recallTiming ? (
              <button
                type="button"
                onClick={onScheduleRecall}
                className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 text-[11px] font-mono cursor-pointer transition-colors max-w-full ${
                  recallTiming.status === 'overdue'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:border-red-400'
                    : recallTiming.status === 'today'
                    ? 'bg-[#F5B51B]/10 border-[#F5B51B]/30 text-[#F5B51B] hover:border-[#F5B51B]'
                    : 'bg-[#3995FF]/10 border-[#3995FF]/30 text-[#3995FF] hover:border-[#3995FF]'
                }`}
                title="Click to reschedule callback"
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span className="truncate font-medium">{recallTiming.formattedTime}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onScheduleRecall}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--crm-bg)] hover:bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] hover:border-[#3995FF]/50 text-[var(--crm-muted)] hover:text-[var(--crm-text)] text-[11px] font-mono transition-colors cursor-pointer"
                title="Schedule Follow-Up Callback"
              >
                <Calendar className="w-3 h-3" />
                <span>Set Re-Call</span>
              </button>
            )}
          </div>
        </div>

        {/* ── CONTEXT: SCOPE & NOTES PREVIEW ── */}
        <div className="min-w-0 flex flex-col gap-1">
          {(lead.services?.length || lead.budget || lead.packageImage) && (
            <div className="flex items-center gap-1 flex-wrap">
              {lead.budget && (
                <span className="px-1.5 py-0.2 rounded bg-[var(--crm-accent)]/10 text-[var(--crm-accent)] border border-[var(--crm-accent)]/25 text-[9px] font-mono font-semibold">
                  {lead.budget}
                </span>
              )}
              {lead.services?.slice(0, 2).map((s) => (
                <span
                  key={s}
                  className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] text-[var(--crm-muted)] border border-[var(--crm-border)] text-[9px] font-mono"
                >
                  {s}
                </span>
              ))}
              {lead.packageImage && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewImage?.(lead.packageImage!);
                  }}
                  className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] hover:border-[var(--crm-accent)]/50 text-[var(--crm-text)] border border-[var(--crm-border)] text-[9px] font-mono flex items-center gap-1 cursor-zoom-in"
                  title="Preview Attached Package Image"
                >
                  <Eye className="w-2.5 h-2.5 text-[var(--crm-accent)]" />
                  Pkg
                </button>
              )}
            </div>
          )}
          <p className="text-xs font-body text-[var(--crm-muted)] truncate">
            {lead.recallNote ? `[Re-call: ${lead.recallNote}] ` : ''}
            {lead.notes || (!lead.services?.length && !lead.budget ? 'Click to view details & timeline' : '')}
          </p>
        </div>

        {/* ── RIGHT SECTION: QUICK VIEW, MARK INTERESTED, EDIT, DELETE & MORE MENU ── */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-end gap-1 shrink-0"
        >
          <button
            type="button"
            onClick={onInspect}
            className="w-8 h-8 rounded-lg bg-[var(--crm-surface-elevated)] hover:bg-[var(--crm-accent)]/15 border border-[var(--crm-border)] hover:border-[var(--crm-accent)]/40 text-[var(--crm-muted)] hover:text-[var(--crm-accent)] flex items-center justify-center transition-colors cursor-pointer"
            title="Quick View Lead Drawer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {lead.status !== 'interested' && (
            <button
              type="button"
              onClick={() => onStatusChange(lead.id, 'interested')}
              className="w-8 h-8 rounded-lg bg-[var(--crm-accent)]/10 hover:bg-[var(--crm-accent)] border border-[var(--crm-accent)]/25 text-[var(--crm-accent)] hover:text-[#080808] flex items-center justify-center transition-colors cursor-pointer"
              title="Mark Interested"
            >
              <Flame className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onEdit}
            className="w-8 h-8 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)] border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] flex items-center justify-center transition-colors cursor-pointer"
            title="Edit Lead"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="w-8 h-8 rounded-lg bg-[var(--crm-surface-elevated)] hover:bg-red-500/15 hover:border-red-500/35 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
            title="Delete Lead"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* More Actions Popover */}
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                moreOpen
                  ? 'bg-[var(--crm-surface-elevated)] border-[var(--crm-accent)]/50 text-[var(--crm-text)]'
                  : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
              }`}
              title="More Actions"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            <AnimatePresence>
              {moreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 bottom-full mb-1.5 xl:bottom-auto xl:top-full xl:mt-1.5 z-50 w-48 rounded-xl bg-[var(--crm-surface)] border border-[var(--crm-border)] p-1 shadow-2xl flex flex-col gap-0.5 text-[11px] font-body"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onInspect();
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
                    <span>Open Details Drawer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onScheduleRecall();
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#3995FF]" />
                    <span>Schedule Re-Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      handleCopyPhone();
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[var(--crm-muted)]" />
                    <span>Copy Phone Number</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onTogglePriority();
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 text-[#F5B51B]" />
                    <span>{lead.priority === 'high' ? 'Clear High Priority' : 'Mark High Priority'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onStatusChange(lead.id, 'converted');
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                    <span>Mark Converted</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onStatusChange(lead.id, 'not_interested');
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] flex items-center gap-2 cursor-pointer"
                  >
                    <Snowflake className="w-3.5 h-3.5 text-red-400" />
                    <span>Move to Cold</span>
                  </button>
                  <div className="my-0.5 border-t border-[var(--crm-border)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onDelete();
                    }}
                    className="px-2.5 py-2 rounded-lg text-left text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Lead</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

