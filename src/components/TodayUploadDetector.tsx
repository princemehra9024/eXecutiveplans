import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  UploadCloud,
  FileSpreadsheet,
  CalendarCheck,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  FileCheck2
} from 'lucide-react';
import { CsvBatchSummary, CsvImportResult } from '../types/lead';

export interface CsvUploadFeedback {
  status: 'idle' | 'parsing' | 'success' | 'error';
  progress: number;
  fileName?: string;
  message?: string;
}

interface TodayUploadDetectorProps {
  isDragging: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onBrowseClick: () => void;
  uploadFeedback: CsvUploadFeedback;
  todayLeadsCount: number;
  todayPendingCount: number;
  todayBatches: CsvBatchSummary[];
  recentBatches: CsvBatchSummary[];
  activeTab: string;
  selectedBatchId: string;
  lastImport: CsvImportResult | null;
  onSelectTodayTab: () => void;
  onSelectBatch: (batchId: string) => void;
  onDeleteBatch: (batchId: string, batchName: string) => void;
}

export default function TodayUploadDetector({
  isDragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onBrowseClick,
  uploadFeedback,
  todayLeadsCount,
  todayPendingCount,
  todayBatches,
  recentBatches,
  activeTab,
  selectedBatchId,
  lastImport,
  onSelectTodayTab,
  onSelectBatch,
  onDeleteBatch
}: TodayUploadDetectorProps) {
  const todayLabel = new Date().toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  const contactedToday = Math.max(0, todayLeadsCount - todayPendingCount);
  const progressPct = todayLeadsCount > 0 ? Math.round((contactedToday / todayLeadsCount) * 100) : 0;
  const visibleBatches = todayBatches.length > 0 ? todayBatches : recentBatches;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
      {/* ── LEFT: DRAG & DROP CSV STUDIO (7 Cols) ── */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={onBrowseClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onBrowseClick();
          }
        }}
        className={`lg:col-span-7 relative p-5 md:p-6 rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden group flex flex-col justify-between bg-[var(--crm-surface)] ${
          isDragging
            ? 'border-[var(--crm-accent)] bg-[var(--crm-accent)]/[0.06] ring-1 ring-[var(--crm-accent)]/40'
            : 'border-dashed border-[var(--crm-border-strong)] hover:border-[var(--crm-accent)]/70 hover:bg-[var(--crm-surface-elevated)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-left">
            <motion.div
              animate={
                isDragging
                  ? { y: -4, scale: 1.08 }
                  : uploadFeedback.status === 'parsing'
                  ? { scale: [1, 1.06, 1] }
                  : { y: 0, scale: 1 }
              }
              transition={{ duration: 0.4, repeat: uploadFeedback.status === 'parsing' ? Infinity : 0 }}
              className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-none transition-colors ${
                isDragging || uploadFeedback.status === 'parsing'
                  ? 'bg-[var(--crm-accent)]/15 border-[var(--crm-accent)]/40 text-[var(--crm-accent)]'
                  : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-text)] group-hover:border-[var(--crm-accent)]/40 group-hover:text-[var(--crm-accent)]'
              }`}
            >
              <UploadCloud className="w-5 h-5" />
            </motion.div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-sm md:text-base font-bold tracking-tight text-[var(--crm-text)]">
                  {isDragging ? 'Release to Import CSV File' : 'Import Leads CSV'}
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] font-mono text-[10px] text-[var(--crm-muted)]">
                  .CSV • Auto-Dedup
                </span>
              </div>
              <p className="font-body text-xs text-[var(--crm-muted)] mt-1 max-w-md leading-relaxed">
                Drag and drop contact lists here or browse files. Automatically maps{' '}
                <span className="text-[var(--crm-text)] font-medium">Name, Phone, Email, Source</span> and flags duplicates.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBrowseClick();
            }}
            className="px-4 py-2 rounded-xl bg-[var(--crm-surface-elevated)] hover:bg-[var(--crm-accent)] border border-[var(--crm-border)] hover:border-[var(--crm-accent)] text-[var(--crm-text)] hover:text-[#080808] text-xs font-body font-semibold transition-all shrink-0 cursor-pointer self-start sm:self-center"
          >
            Browse CSV
          </button>
        </div>

        {/* Upload Progress, Validation Status & Feedback Row */}
        <AnimatePresence mode="wait">
          {uploadFeedback.status === 'parsing' ? (
            <motion.div
              key="parsing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 pt-3.5 border-t border-[var(--crm-border)]"
            >
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className="text-[var(--crm-text)] font-medium truncate">
                  Validating & importing {uploadFeedback.fileName}...
                </span>
                <span className="text-[var(--crm-accent)] font-semibold">{uploadFeedback.progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--crm-surface-elevated)] overflow-hidden">
                <motion.div
                  initial={{ width: '10%' }}
                  animate={{ width: `${uploadFeedback.progress}%` }}
                  transition={{ duration: 0.25 }}
                  className="h-full rounded-full bg-[var(--crm-accent)]"
                />
              </div>
            </motion.div>
          ) : uploadFeedback.status === 'error' ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="mt-4 pt-3.5 border-t border-[var(--crm-border)] flex items-center gap-2 text-xs font-body text-red-400"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{uploadFeedback.message || 'Invalid CSV file or unreadable rows.'}</span>
            </motion.div>
          ) : lastImport ? (
            <motion.div
              key={lastImport.batchId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectBatch(lastImport.batchId);
              }}
              className="mt-4 pt-3.5 border-t border-[var(--crm-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
            >
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--crm-accent)]/10 border border-[var(--crm-accent)]/30 text-[var(--crm-accent)] font-semibold">
                  <FileCheck2 className="w-3 h-3" />
                  Valid CSV
                </span>
                <span className="font-semibold text-[var(--crm-text)] truncate max-w-[180px]">
                  {lastImport.batchName}
                </span>
                <span className="text-[var(--crm-muted)]">
                  {lastImport.totalParsed} rows •{' '}
                  <span className="text-[var(--crm-accent)]">{lastImport.newLeads.length} imported</span>
                  {lastImport.duplicateCount > 0 && (
                    <span className="text-[#F5B51B]"> • {lastImport.duplicateCount} duplicates skipped</span>
                  )}
                </span>
              </div>
              <span className="text-[var(--crm-accent)] font-semibold hover:underline flex items-center gap-1 shrink-0">
                Filter File <ArrowRight className="w-3 h-3" />
              </span>
            </motion.div>
          ) : (
            <div className="mt-4 pt-3 border-t border-[var(--crm-border)] flex items-center justify-between text-[11px] font-mono text-[var(--crm-muted)]">
              <span>Ready for drag & drop (.csv, UTF-8)</span>
              <span>Instant duplicate phone protection</span>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* ── RIGHT: TODAY CSV ACTIVITY & FILE HISTORY (5 Cols) ── */}
      <div className="lg:col-span-5 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-5 md:p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-none ${
                  todayLeadsCount > 0
                    ? 'bg-[var(--crm-accent)]/10 border-[var(--crm-accent)]/30 text-[var(--crm-accent)]'
                    : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-muted)]'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--crm-muted)]">
                    {todayLeadsCount > 0 ? 'Today CSV Active' : 'Daily Log'}
                  </span>
                  {todayLeadsCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--crm-accent)]" />
                  )}
                </div>
                <h3 className="font-display text-sm md:text-base font-bold tracking-tight text-[var(--crm-text)]">
                  {todayLabel}
                </h3>
              </div>
            </div>

            {todayLeadsCount > 0 && (
              <button
                type="button"
                onClick={onSelectTodayTab}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-semibold transition-all cursor-pointer shrink-0 border ${
                  activeTab === 'today'
                    ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                    : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] hover:border-[var(--crm-accent)]/50 text-[var(--crm-text)]'
                }`}
              >
                {activeTab === 'today' ? `Today Active (${todayLeadsCount})` : `Filter Today (${todayLeadsCount})`}
              </button>
            )}
          </div>

          {todayLeadsCount > 0 ? (
            <div className="mb-3.5">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className="text-[var(--crm-muted)]">
                  <strong className="text-[var(--crm-text)]">{contactedToday}</strong> of{' '}
                  <strong className="text-[var(--crm-text)]">{todayLeadsCount}</strong> contacted today
                </span>
                <span className="text-[var(--crm-accent)] font-semibold">{progressPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--crm-surface-elevated)] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[var(--crm-accent)]"
                />
              </div>
            </div>
          ) : (
            <div className="mb-3 px-3 py-2.5 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-xs font-body text-[var(--crm-muted)] flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>No leads uploaded today yet. Import a CSV to track daily progress.</span>
            </div>
          )}
        </div>

        {/* Uploaded File History */}
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)] mb-1.5">
            <span>{todayBatches.length > 0 ? "Today's Uploaded Files" : 'Recent Uploaded Files'}</span>
            {visibleBatches.length > 0 && <span>{visibleBatches.length} file{visibleBatches.length > 1 ? 's' : ''}</span>}
          </div>
          {visibleBatches.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 max-h-[68px] overflow-y-auto">
              {visibleBatches.slice(0, 4).map((b) => {
                const isActive = selectedBatchId === b.batchId;
                const timeLabel = new Date(b.uploadedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                return (
                  <div
                    key={b.batchId}
                    className={`inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-lg border text-[11px] font-mono transition-colors ${
                      isActive
                        ? 'bg-[var(--crm-accent)]/10 border-[var(--crm-accent)]/50 text-[var(--crm-text)]'
                        : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:border-[var(--crm-border-strong)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBatch(isActive ? 'all' : b.batchId)}
                      className="flex items-center gap-1.5 cursor-pointer hover:text-[var(--crm-text)]"
                      title={`${b.batchName} • Uploaded ${timeLabel}`}
                    >
                      <FileSpreadsheet className="w-3 h-3 text-[var(--crm-accent)] flex-none" />
                      <span className="truncate max-w-[110px] text-[var(--crm-text)]">{b.batchName}</span>
                      <span className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] text-[10px] font-semibold text-[var(--crm-muted)]">
                        {b.total}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBatch(b.batchId, b.batchName)}
                      className="p-1 rounded hover:bg-red-500/15 text-[var(--crm-muted)] hover:text-red-400 transition-colors cursor-pointer"
                      title={`Remove ${b.batchName} batch`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] font-mono text-[var(--crm-muted)] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
              <span>{todayLeadsCount} manual leads tracked today</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
