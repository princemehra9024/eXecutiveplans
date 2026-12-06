import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Flame,
  Calendar,
  PhoneMissed,
  UserX,
  SkipForward,
  CheckCircle2,
  Zap,
  Building
} from 'lucide-react';
import { Lead, LeadStatus } from '../types/lead';

interface FocusCallQueueModalProps {
  queue: Lead[];
  onClose: () => void;
  onUpdateLead: (id: string, updates: Partial<Lead>, actionLogText?: string) => void;
  onOpenWhatsApp: (lead: Lead) => void;
}

export default function FocusCallQueueModal({
  queue,
  onClose,
  onUpdateLead,
  onOpenWhatsApp
}: FocusCallQueueModalProps) {
  const [index, setIndex] = useState(0);
  const [noteInput, setNoteInput] = useState(queue[0]?.notes || '');
  const [copied, setCopied] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  const currentLead = queue[index];
  const isFinished = !currentLead || index >= queue.length;

  const advanceNext = (nextIdx: number) => {
    setIndex(nextIdx);
    setNoteInput(queue[nextIdx]?.notes || '');
    setCopied(false);
  };

  const handleDisposition = (
    status: LeadStatus,
    actionText: string,
    recallHoursOffset?: number,
    tomorrow11am?: boolean
  ) => {
    if (!currentLead) return;

    let recallDate = currentLead.recallDate;
    if (recallHoursOffset) {
      const d = new Date(Date.now() + recallHoursOffset * 3600 * 1000);
      recallDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    } else if (tomorrow11am) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(11, 0, 0, 0);
      recallDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    onUpdateLead(
      currentLead.id,
      {
        status,
        recallDate,
        notes: noteInput.trim() || currentLead.notes
      },
      actionText
    );
    setCompletedCount((c) => c + 1);
    advanceNext(index + 1);
  };

  const handleCopy = () => {
    if (!currentLead?.phone) return;
    navigator.clipboard.writeText(currentLead.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const progressPct = queue.length > 0 ? Math.min(100, Math.round((index / queue.length) * 100)) : 100;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl rounded-2xl bg-[#111111] border border-[#262626] text-[#F5F5F5] shadow-2xl overflow-hidden"
      >
        {/* Top Progress Strip */}
        <div className="h-1 w-full bg-[#161616]">
          <div
            className="h-full bg-[#00D6A0] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-6 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-brand/20 border border-brand/40 text-brand flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display text-base md:text-lg font-bold uppercase tracking-tight">
                  Focus Call Queue
                </h3>
                <p className="font-mono text-[11px] text-white/55">
                  {isFinished
                    ? `Session Complete • ${completedCount} Leads Processed`
                    : `Prospect ${index + 1} of ${queue.length} • ${completedCount} Completed`}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isFinished ? (
            <div className="py-10 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-display text-2xl font-black uppercase tracking-tight mb-2">
                Queue Cleared!
              </h4>
              <p className="font-body text-sm text-white/60 max-w-sm mb-6">
                You worked through {completedCount} contacts in this focus session. All statuses, callbacks, and logs are saved.
              </p>
              <button
                onClick={onClose}
                className="px-6 py-3 rounded-full bg-brand text-brand-foreground font-body text-xs font-bold uppercase tracking-wider hover:scale-105 transition-transform cursor-pointer"
              >
                Return to Pipeline
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Current Prospect Card */}
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h4 className="font-display text-2xl font-black uppercase tracking-tight text-white truncate">
                        {currentLead.name}
                      </h4>
                      {(currentLead.batchName || currentLead.source) && (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-white/70">
                          {currentLead.batchName || currentLead.source}
                        </span>
                      )}
                    </div>
                    {currentLead.company && (
                      <p className="font-body text-xs text-white/60 flex items-center gap-1.5 mb-2">
                        <Building className="w-3.5 h-3.5 text-brand" />
                        <span>{currentLead.company}</span>
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      <span className="font-mono text-lg font-bold text-emerald-300 tracking-wide">
                        {currentLead.phone}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/60 hover:text-white cursor-pointer"
                        title="Copy Number"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {currentLead.alternateContacts && currentLead.alternateContacts.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {currentLead.alternateContacts.map((alt) => (
                          <a
                            key={alt.id}
                            href={`tel:${alt.phone}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 border border-white/10 text-[11px] font-mono text-white/75 hover:text-emerald-300 transition-colors"
                          >
                            <Phone className="w-3 h-3 text-brand" />
                            <span>{alt.name ? `${alt.name}: ` : ''}{alt.phone}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Call & WhatsApp Primary Buttons */}
                  <div className="flex sm:flex-col gap-2 shrink-0">
                    <a
                      href={`tel:${currentLead.phone}`}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg hover:scale-105 transition-transform"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call Now</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenWhatsApp(currentLead)}
                      className="px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Call Notes Input */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1.5">
                  Call Notes (Saved Automatically on Action)
                </label>
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Jot down quick remarks during the call (budget, requirements, callback time)..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-body text-white placeholder-white/30 outline-none focus:border-brand resize-none"
                />
              </div>

              {/* Quick Disposition & Advance Buttons */}
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-white/50 mb-2">
                  Select Call Outcome & Move Next
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDisposition('interested', 'Focus Call: Marked Interested')}
                    className="py-3 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Flame className="w-4 h-4" />
                    <span>Interested</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDisposition('recall', 'Focus Call: No Answer — Re-Call in +2h', 2)
                    }
                    className="py-3 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <PhoneMissed className="w-4 h-4" />
                    <span>No Answer (+2h)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDisposition('recall', 'Focus Call: Scheduled Tomorrow 11 AM', undefined, true)
                    }
                    className="py-3 px-4 rounded-xl bg-blue-500/15 hover:bg-blue-500/30 border border-blue-500/40 text-blue-300 font-mono text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Tomorrow 11 AM</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDisposition('not_interested', 'Focus Call: Marked Not Interested')
                    }
                    className="py-3 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-mono text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <UserX className="w-4 h-4" />
                    <span>Not Interested</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => index > 0 && advanceNext(index - 1)}
                  disabled={index === 0}
                  className="text-white/50 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() => advanceNext(index + 1)}
                  className="flex items-center gap-1.5 text-white/70 hover:text-brand cursor-pointer"
                >
                  <span>Skip Contact</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

