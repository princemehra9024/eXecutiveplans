import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Clock, Flame, CheckCircle2, X, Check } from 'lucide-react';
import { LeadStatus } from '../types/lead';

interface StatusSelectMenuProps {
  status: LeadStatus;
  onChange: (s: LeadStatus) => void;
  onScheduleRecall?: () => void;
  hasRecallDate?: boolean;
  compact?: boolean;
}

export const STATUS_CONFIG: Record<
  LeadStatus,
  {
    label: string;
    textClass: string;
    badgeClass: string;
    dotHex: string;
    icon: React.ReactNode;
  }
> = {
  pending: {
    label: 'Pending',
    textClass: 'text-[#F5B51B]',
    badgeClass: 'bg-[#F5B51B]/10 border-[#F5B51B]/30 text-[#F5B51B]',
    dotHex: '#F5B51B',
    icon: <span className="w-1.5 h-1.5 rounded-full bg-[#F5B51B]" />
  },
  interested: {
    label: 'Interested',
    textClass: 'text-[#00D6A0]',
    badgeClass: 'bg-[#00D6A0]/10 border-[#00D6A0]/30 text-[#00D6A0]',
    dotHex: '#00D6A0',
    icon: <Flame className="w-3 h-3 text-[#00D6A0]" />
  },
  recall: {
    label: 'Re-Call',
    textClass: 'text-[#3995FF]',
    badgeClass: 'bg-[#3995FF]/10 border-[#3995FF]/30 text-[#3995FF]',
    dotHex: '#3995FF',
    icon: <Clock className="w-3 h-3 text-[#3995FF]" />
  },
  converted: {
    label: 'Converted',
    textClass: 'text-purple-400',
    badgeClass: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
    dotHex: '#A855F7',
    icon: <CheckCircle2 className="w-3 h-3 text-purple-400" />
  },
  not_interested: {
    label: 'Cold',
    textClass: 'text-red-400',
    badgeClass: 'bg-red-500/10 border-red-500/30 text-red-400',
    dotHex: '#EF4444',
    icon: <X className="w-3 h-3 text-red-400" />
  }
};

export default function StatusSelectMenu({
  status,
  onChange,
  onScheduleRecall,
  hasRecallDate,
  compact = false
}: StatusSelectMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      window.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const current = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  const handleSelect = (s: LeadStatus) => {
    onChange(s);
    setIsOpen(false);
    if (s === 'recall' && !hasRecallDate && onScheduleRecall) {
      setTimeout(() => onScheduleRecall(), 140);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className="relative inline-block text-left"
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg border font-mono font-semibold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } ${current.badgeClass} hover:brightness-110`}
      >
        {current.icon}
        <span>{current.label}</span>
        <ChevronDown
          className={`w-3 h-3 opacity-75 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 top-full mt-1.5 z-50 w-44 rounded-xl bg-[var(--crm-surface)] border border-[var(--crm-border)] p-1 shadow-2xl flex flex-col gap-0.5"
          >
            {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((key) => {
              const cfg = STATUS_CONFIG[key];
              const isSelected = key === status;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={`flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-lg text-left font-mono text-[11px] font-medium uppercase tracking-wider transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--crm-surface-elevated)] text-[var(--crm-text)] font-semibold'
                      : 'text-[var(--crm-muted)] hover:bg-[var(--crm-surface-elevated)] hover:text-[var(--crm-text)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="flex-none">{cfg.icon}</span>
                    <span className={`truncate ${isSelected ? cfg.textClass : ''}`}>{cfg.label}</span>
                  </span>
                  {isSelected && <Check className="w-3 h-3 text-[var(--crm-accent)] shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
