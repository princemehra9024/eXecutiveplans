import React from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { LeadStats, LeadStatus } from '../types/lead';
import AnimatedCounter from './AnimatedCounter';

interface PipelineOverviewBarProps {
  stats: LeadStats;
  activeTab: string;
  onSelectStage: (stage: LeadStatus) => void;
  onResetTab: () => void;
}

const STAGES: {
  key: LeadStatus;
  statKey: keyof Pick<LeadStats, 'pending' | 'interested' | 'recall' | 'converted' | 'notInterested'>;
  label: string;
  hex: string;
  barClass: string;
  activeClass: string;
}[] = [
  {
    key: 'pending',
    statKey: 'pending',
    label: 'Pending',
    hex: '#F5B51B',
    barClass: 'bg-[#F5B51B]',
    activeClass: 'border-[#F5B51B]/60 bg-[#F5B51B]/[0.06]'
  },
  {
    key: 'interested',
    statKey: 'interested',
    label: 'Interested',
    hex: '#00D6A0',
    barClass: 'bg-[#00D6A0]',
    activeClass: 'border-[#00D6A0]/60 bg-[#00D6A0]/[0.06]'
  },
  {
    key: 'recall',
    statKey: 'recall',
    label: 'Re-Call',
    hex: '#3995FF',
    barClass: 'bg-[#3995FF]',
    activeClass: 'border-[#3995FF]/60 bg-[#3995FF]/[0.06]'
  },
  {
    key: 'converted',
    statKey: 'converted',
    label: 'Converted',
    hex: '#A855F7',
    barClass: 'bg-purple-500',
    activeClass: 'border-purple-500/60 bg-purple-500/[0.06]'
  },
  {
    key: 'not_interested',
    statKey: 'notInterested',
    label: 'Cold',
    hex: '#EF4444',
    barClass: 'bg-red-500',
    activeClass: 'border-red-500/60 bg-red-500/[0.06]'
  }
];

export default function PipelineOverviewBar({
  stats,
  activeTab,
  onSelectStage,
  onResetTab
}: PipelineOverviewBarProps) {
  if (stats.total === 0) return null;

  const engagedCount = stats.interested + stats.converted + stats.recall;
  const engagedPct = Math.round((engagedCount / stats.total) * 100);
  const convPct = Math.round((stats.converted / stats.total) * 100);
  const isStageFiltered = STAGES.some((s) => s.key === activeTab);

  return (
    <div className="mb-6 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-4 md:p-5">
      {/* Header Telemetry Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--crm-text)]">
            Pipeline Flow
          </span>
          <span className="h-3 w-px bg-[var(--crm-border)] hidden sm:block" />
          <span className="font-mono text-[11px] text-[var(--crm-muted)]">
            Active / Warm:{' '}
            <strong className="text-[var(--crm-accent)]">{engagedPct}%</strong>
          </span>
          <span className="font-mono text-[11px] text-[var(--crm-muted)]">
            Conversion:{' '}
            <strong className="text-[var(--crm-text)]">{convPct}%</strong>
          </span>
        </div>

        {isStageFiltered && (
          <button
            type="button"
            onClick={onResetTab}
            className="text-[11px] font-mono text-[var(--crm-accent)] hover:underline cursor-pointer"
          >
            Show All Stages
          </button>
        )}
      </div>

      {/* Horizontal Flow Stepper: Pending -> Interested -> Re-Call -> Converted -> Cold */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {STAGES.map((stage, idx) => {
          const count = stats[stage.statKey];
          const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
          const isActive = activeTab === stage.key;

          return (
            <div key={stage.key} className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectStage(stage.key)}
                className={`flex-1 text-left p-3 rounded-xl border transition-all duration-150 cursor-pointer ${
                  isActive
                    ? stage.activeClass
                    : 'border-[var(--crm-border)] bg-[var(--crm-surface-elevated)]/60 hover:bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: stage.hex }}
                    />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--crm-muted)] truncate">
                      {stage.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--crm-muted)]">{pct}%</span>
                </div>

                <div className="font-display text-lg md:text-xl font-bold text-[var(--crm-text)] leading-none mb-2">
                  <AnimatedCounter value={count} />
                </div>

                <div className="w-full h-1 rounded-full bg-[var(--crm-bg)] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${stage.barClass}`}
                  />
                </div>
              </button>

              {idx < STAGES.length - 1 && (
                <ChevronRight className="hidden lg:block w-3.5 h-3.5 text-[var(--crm-border-strong)] shrink-0 -mr-1" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

