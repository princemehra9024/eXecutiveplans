import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Phone,
  MessageCircle,
  Calendar,
  Flame,
  Clock,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
  Edit3,
  Snowflake,
  GripVertical
} from 'lucide-react';
import { Lead, LeadStatus } from '../types/lead';
import { getRecallTiming, isUploadedToday } from '../utils/leadCsv';

interface LeadBoardViewProps {
  leads: Lead[];
  onStatusChange: (id: string, status: LeadStatus) => void;
  onScheduleRecall: (lead: Lead) => void;
  onWhatsApp: (lead: Lead) => void;
  onInspect: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
}

const COLUMNS: {
  status: LeadStatus;
  title: string;
  dotHex: string;
  nextStatus?: LeadStatus;
  nextLabel?: string;
  icon: React.ReactNode;
}[] = [
  {
    status: 'pending',
    title: 'Pending',
    dotHex: '#F5B51B',
    nextStatus: 'interested',
    nextLabel: 'Interested',
    icon: <Clock className="w-3.5 h-3.5 text-[#F5B51B]" />
  },
  {
    status: 'interested',
    title: 'Interested',
    dotHex: '#00D6A0',
    nextStatus: 'converted',
    nextLabel: 'Convert',
    icon: <Flame className="w-3.5 h-3.5 text-[#00D6A0]" />
  },
  {
    status: 'recall',
    title: 'Re-Call',
    dotHex: '#3995FF',
    nextStatus: 'interested',
    nextLabel: 'Interested',
    icon: <Calendar className="w-3.5 h-3.5 text-[#3995FF]" />
  },
  {
    status: 'converted',
    title: 'Converted',
    dotHex: '#A855F7',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
  },
  {
    status: 'not_interested',
    title: 'Cold',
    dotHex: '#EF4444',
    nextStatus: 'pending',
    nextLabel: 'Reopen',
    icon: <Snowflake className="w-3.5 h-3.5 text-red-400" />
  }
];

export default function LeadBoardView({
  leads,
  onStatusChange,
  onScheduleRecall,
  onWhatsApp,
  onInspect,
  onEdit
}: LeadBoardViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<LeadStatus | null>(null);

  const handleCopy = (e: React.MouseEvent, id: string, phone: string) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(id);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: LeadStatus) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverCol(null);
    setDraggingId(null);
    if (!leadId) return;
    const draggedLead = leads.find((l) => l.id === leadId);
    if (draggedLead && draggedLead.status !== targetStatus) {
      onStatusChange(leadId, targetStatus);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 items-start">
      {COLUMNS.map((col) => {
        const items = leads.filter((l) => l.status === col.status);
        const isDropTarget = dragOverCol === col.status;

        return (
          <div
            key={col.status}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverCol !== col.status) setDragOverCol(col.status);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.status) setDragOverCol(null);
            }}
            onDrop={(e) => handleDrop(e, col.status)}
            className={`rounded-2xl border p-3 flex flex-col gap-2.5 min-h-[320px] transition-all duration-150 ${
              isDropTarget
                ? 'border-[var(--crm-accent)] bg-[var(--crm-accent)]/[0.04] ring-1 ring-[var(--crm-accent)]/30'
                : 'border-[var(--crm-border)] bg-[var(--crm-surface)]'
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between px-1 pb-2.5 border-b border-[var(--crm-border)]">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: col.dotHex }}
                />
                {col.icon}
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--crm-text)]">
                  {col.title}
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-muted)] font-mono text-[10px] font-semibold">
                {items.length}
              </span>
            </div>

            {/* Cards Stack */}
            <div className="flex flex-col gap-2 max-h-[640px] overflow-y-auto pr-0.5">
              {items.length === 0 ? (
                <div
                  className={`py-10 px-3 rounded-xl border border-dashed text-center text-[11px] font-mono transition-colors ${
                    isDropTarget
                      ? 'border-[var(--crm-accent)] text-[var(--crm-accent)] bg-[var(--crm-accent)]/[0.05]'
                      : 'border-[var(--crm-border)] text-[var(--crm-muted)]'
                  }`}
                >
                  {isDropTarget ? `Drop to move to ${col.title}` : `No leads in ${col.title}`}
                </div>
              ) : (
                items.map((lead) => {
                  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
                  const timing = getRecallTiming(lead.recallDate);
                  const today = isUploadedToday(lead);
                  const isBeingDragged = draggingId === lead.id;

                  return (
                    <motion.div
                      key={lead.id}
                      layout="position"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: isBeingDragged ? 0.5 : 1, y: 0 }}
                    >
                      <div
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead.id)}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onInspect(lead)}
                        className="p-3 rounded-xl border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] bg-[var(--crm-surface-elevated)]/80 hover:bg-[var(--crm-surface-elevated)] transition-colors cursor-pointer group"
                      >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <GripVertical className="w-3.5 h-3.5 text-[var(--crm-muted)]/40 group-hover:text-[var(--crm-muted)] mt-0.5 shrink-0 cursor-grab" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display text-xs font-semibold text-[var(--crm-text)] group-hover:text-[var(--crm-accent)] transition-colors truncate">
                                {lead.name}
                              </span>
                              {today && (
                                <span className="px-1.5 py-0.2 rounded bg-[var(--crm-accent)]/12 text-[var(--crm-accent)] border border-[var(--crm-accent)]/30 text-[8px] font-mono font-semibold uppercase">
                                  Today
                                </span>
                              )}
                            </div>
                            {lead.company && (
                              <p className="text-[11px] text-[var(--crm-muted)] truncate">{lead.company}</p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(lead);
                          }}
                          className="p-1 rounded text-[var(--crm-muted)] hover:text-[var(--crm-text)] opacity-60 group-hover:opacity-100 cursor-pointer shrink-0"
                          title="Edit Lead"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Phone + Copy */}
                      <div className="flex items-center gap-1.5 mb-2 pl-5">
                        <span className="font-mono text-[11px] font-medium text-[var(--crm-text)] truncate">
                          {lead.phone}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(e, lead.id, lead.phone)}
                          className="p-1 rounded text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer shrink-0"
                          title="Copy Phone Number"
                        >
                          {copiedId === lead.id ? (
                            <Check className="w-3 h-3 text-[var(--crm-accent)]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {/* Scope & Source */}
                      {(lead.services?.length || lead.budget || lead.batchName || lead.source) && (
                        <div className="flex flex-wrap gap-1 mb-2 pl-5">
                          {lead.budget && (
                            <span className="px-1.5 py-0.2 rounded bg-[var(--crm-accent)]/10 text-[var(--crm-accent)] text-[9px] font-mono font-semibold">
                              {lead.budget}
                            </span>
                          )}
                          {lead.services?.slice(0, 2).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] border border-[var(--crm-border)] text-[var(--crm-muted)] text-[9px] font-mono"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Recall Badge */}
                      {timing && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            onScheduleRecall(lead);
                          }}
                          className={`ml-5 px-2 py-1 rounded-lg text-[10px] font-mono font-medium mb-2 flex items-center gap-1.5 border ${
                            timing.status === 'overdue'
                              ? 'bg-red-500/10 border-red-500/25 text-red-400'
                              : timing.status === 'today'
                              ? 'bg-[#F5B51B]/10 border-[#F5B51B]/25 text-[#F5B51B]'
                              : 'bg-[#3995FF]/10 border-[#3995FF]/25 text-[#3995FF]'
                          }`}
                        >
                          <Clock className="w-3 h-3 flex-none" />
                          <span className="truncate">{timing.formattedTime}</span>
                        </div>
                      )}

                      {/* Quick Action Footer */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-2 border-t border-[var(--crm-border)] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1">
                          <a
                            href={`tel:${lead.phone}`}
                            className="p-1.5 rounded-lg bg-[var(--crm-accent)]/10 hover:bg-[var(--crm-accent)] text-[var(--crm-accent)] hover:text-[#080808] transition-colors"
                            title="Call"
                          >
                            <Phone className="w-3 h-3" />
                          </a>
                          {cleanPhone && (
                            <button
                              type="button"
                              onClick={() => onWhatsApp(lead)}
                              className="p-1.5 rounded-lg bg-[var(--crm-surface)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] transition-colors cursor-pointer"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onScheduleRecall(lead)}
                            className="p-1.5 rounded-lg bg-[var(--crm-surface)] hover:border-[#3995FF]/50 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[#3995FF] transition-colors cursor-pointer"
                            title="Schedule Re-Call"
                          >
                            <Calendar className="w-3 h-3" />
                          </button>
                        </div>

                        {col.nextStatus && (
                          <button
                            type="button"
                            onClick={() => onStatusChange(lead.id, col.nextStatus!)}
                            className="px-2 py-1 rounded-lg bg-[var(--crm-surface)] hover:bg-[var(--crm-accent)] border border-[var(--crm-border)] hover:border-[var(--crm-accent)] text-[var(--crm-muted)] hover:text-[#080808] text-[10px] font-mono font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title={`Move to ${col.nextLabel}`}
                          >
                            <span>{col.nextLabel}</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
