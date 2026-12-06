import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, MessageCircle, Clock, CheckCircle2, ChevronDown } from 'lucide-react';
import { Lead, LeadStatus } from '../types/lead';
import { getRecallTiming } from '../utils/leadCsv';

interface RecallCommandRadarProps {
  leads: Lead[];
  onCall: (phone: string) => void;
  onWhatsApp: (lead: Lead) => void;
  onReschedule: (id: string, hoursToAdd: number) => void;
  onOpenScheduleModal: (lead: Lead) => void;
  onCompleteRecall: (id: string, newStatus: LeadStatus) => void;
  onInspectLead?: (lead: Lead) => void;
}

export default function RecallCommandRadar({
  leads,
  onWhatsApp,
  onReschedule,
  onOpenScheduleModal,
  onCompleteRecall,
  onInspectLead
}: RecallCommandRadarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const recallLeads = leads.filter((l) => l.status === 'recall' && l.recallDate);

  const analyzed = recallLeads
    .map((lead) => ({
      lead,
      timing: getRecallTiming(lead.recallDate)
    }))
    .filter((item) => item.timing !== null)
    .sort((a, b) => (a.timing?.diffMinutes || 0) - (b.timing?.diffMinutes || 0));

  const overdue = analyzed.filter((i) => i.timing?.status === 'overdue');
  const today = analyzed.filter((i) => i.timing?.status === 'today');
  const urgentCount = overdue.length + today.length;

  if (recallLeads.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4 md:p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--crm-border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#3995FF]/10 border border-[#3995FF]/30 text-[#3995FF] flex items-center justify-center flex-none">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-sm md:text-base font-bold tracking-tight text-[var(--crm-text)]">
                Re-Call Command Queue
              </h2>
              {urgentCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-400 font-mono text-[10px] font-semibold">
                  {urgentCount} Urgent
                </span>
              )}
            </div>
            <p className="font-body text-xs text-[var(--crm-muted)] mt-0.5">
              Scheduled callbacks sorted by urgency
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-[11px] font-mono">
            <span className="px-2 py-1 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-red-400">
              {overdue.length} Overdue
            </span>
            <span className="px-2 py-1 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[#F5B51B]">
              {today.length} Today
            </span>
            <span className="px-2 py-1 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[#3995FF]">
              {Math.max(0, recallLeads.length - urgentCount)} Upcoming
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[11px] font-mono text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors cursor-pointer"
          >
            <span>{collapsed ? 'Show' : 'Hide'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${collapsed ? '-rotate-90' : ''}`} />
          </button>
        </div>
      </div>

      {/* Radar Items */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden pt-3.5 flex flex-col gap-2"
          >
            {analyzed.slice(0, 4).map(({ lead, timing }) => {
              const isOverdue = timing?.status === 'overdue';
              const cleanPhone = lead.phone.replace(/[^0-9]/g, '');

              return (
                <div
                  key={lead.id}
                  onClick={() => onInspectLead?.(lead)}
                  className={`p-3.5 rounded-xl border transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 cursor-pointer ${
                    isOverdue
                      ? 'bg-[var(--crm-surface-elevated)] border-red-500/35 hover:border-red-400/60'
                      : 'bg-[var(--crm-surface-elevated)]/60 border-[var(--crm-border)] hover:border-[var(--crm-border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center font-display font-bold text-xs uppercase flex-none ${
                        isOverdue
                          ? 'bg-red-500/10 border-red-500/30 text-red-400'
                          : 'bg-[#3995FF]/10 border-[#3995FF]/30 text-[#3995FF]'
                      }`}
                    >
                      {lead.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display font-semibold text-sm text-[var(--crm-text)] truncate">
                          {lead.name}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                            isOverdue
                              ? 'bg-red-500/10 text-red-400 border-red-500/30'
                              : 'bg-[#3995FF]/10 text-[#3995FF] border-[#3995FF]/30'
                          }`}
                        >
                          {timing?.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-0.5 text-xs text-[var(--crm-muted)] truncate">
                        <span className="font-mono text-[var(--crm-text)]">{lead.phone}</span>
                        {lead.company && <span className="truncate">• {lead.company}</span>}
                        {(lead.recallNote || lead.notes) && (
                          <span className="hidden sm:inline truncate opacity-80">
                            — {lead.recallNote || lead.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 flex-wrap shrink-0"
                  >
                    <a
                      href={`tel:${lead.phone}`}
                      className="px-3 py-1.5 rounded-lg bg-[var(--crm-accent)] hover:brightness-110 text-[#080808] font-mono text-[11px] font-semibold flex items-center gap-1.5 transition-all"
                      title="Call Primary Phone"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </a>

                    {cleanPhone && (
                      <button
                        type="button"
                        onClick={() => onWhatsApp(lead)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--crm-surface)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-[var(--crm-accent)] font-mono text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Send WhatsApp Follow-Up"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </button>
                    )}

                    <div className="flex items-center rounded-lg bg-[var(--crm-surface)] border border-[var(--crm-border)] p-0.5">
                      <button
                        type="button"
                        onClick={() => onReschedule(lead.id, 1)}
                        className="px-2 py-1 rounded text-[10px] font-mono text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                        title="Snooze +1 Hour"
                      >
                        +1h
                      </button>
                      <button
                        type="button"
                        onClick={() => onReschedule(lead.id, 24)}
                        className="px-2 py-1 rounded text-[10px] font-mono text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                        title="Move to Tomorrow"
                      >
                        +1d
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenScheduleModal(lead)}
                        className="px-2 py-1 rounded text-[10px] font-mono text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                        title="Pick Custom Date/Time"
                      >
                        Edit
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onCompleteRecall(lead.id, 'interested')}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--crm-surface)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] text-[11px] font-mono font-medium transition-colors flex items-center gap-1 cursor-pointer"
                      title="Mark Interested"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
