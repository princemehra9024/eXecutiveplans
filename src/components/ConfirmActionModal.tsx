import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmActionModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmActionModal({
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
  onCancel
}: ConfirmActionModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  const isDanger = tone === 'danger';

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--crm-surface)] border border-[var(--crm-border)] text-[var(--crm-text)] shadow-2xl overflow-hidden"
      >
        <div className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-none ${
                  isDanger
                    ? 'bg-red-500/10 border-red-500/25 text-red-400'
                    : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                }`}
              >
                {isDanger ? <Trash2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              </div>
              <div>
                <h3 className="font-display text-base font-bold tracking-tight text-[var(--crm-text)]">
                  {title}
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--crm-muted)] mt-0.5">
                  Confirmation Required
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-lg text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] transition-colors cursor-pointer"
              aria-label="Close confirmation dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="font-body text-xs md:text-sm text-[var(--crm-muted)] leading-relaxed mb-6">
            {description}
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)] border border-[var(--crm-border)] text-xs font-body font-semibold text-[var(--crm-text)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`px-4 py-2 rounded-xl text-xs font-body font-semibold transition-all cursor-pointer ${
                isDanger
                  ? 'bg-red-500 hover:bg-red-400 text-white'
                  : 'bg-[#F5B51B] hover:brightness-110 text-black'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

