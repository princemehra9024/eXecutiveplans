import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Globe,
  Play,
  Sparkles,
  Trash2
} from 'lucide-react';
import { DemoItem, WebsiteIndustry } from '../data/demosData';

interface DemoShowcaseCardProps {
  key?: React.Key;
  demo: DemoItem;
  index: number;
  variant: 'standard' | 'flagship' | 'full' | 'list';
  industryIcon: React.ReactNode;
  onSelect: (demo: DemoItem) => void;
  onHoverChange?: (demo: DemoItem | null) => void;
  onDelete?: (id: string) => void;
}

const handleSpotlightMove = (e: React.MouseEvent<HTMLElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
};

export function getDemoJuryMetrics(numStr: string) {
  const n = Math.max(1, parseInt(numStr, 10) || 1);
  const overall = (9.4 + ((n * 3) % 5) * 0.1).toFixed(1);
  const design = (9.5 + ((n * 2) % 4) * 0.1).toFixed(1);
  const ux = (9.3 + ((n * 5) % 5) * 0.1).toFixed(1);
  const dev = (9.4 + ((n * 7) % 5) * 0.1).toFixed(1);
  return { overall, design, ux, dev };
}

function ViewfinderBrackets({ accent }: { accent: string }) {
  return (
    <div className="pointer-events-none absolute inset-2.5 z-20 opacity-0 group-hover:opacity-100 transition-all duration-300 scale-95 group-hover:scale-100">
      <span
        className="absolute top-0 left-0 w-3.5 h-3.5 border-t-[1.5px] border-l-[1.5px] rounded-tl-[2px]"
        style={{ borderColor: accent }}
      />
      <span
        className="absolute top-0 right-0 w-3.5 h-3.5 border-t-[1.5px] border-r-[1.5px] rounded-tr-[2px]"
        style={{ borderColor: accent }}
      />
      <span
        className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-[1.5px] border-l-[1.5px] rounded-bl-[2px]"
        style={{ borderColor: accent }}
      />
      <span
        className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-[1.5px] border-r-[1.5px] rounded-br-[2px]"
        style={{ borderColor: accent }}
      />
    </div>
  );
}

function ModeIndicator({ demo }: { demo: DemoItem }) {
  const isLive = demo.mode === 'live-url';
  return (
    <span
      className="inline-flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em]"
      style={{ color: `color-mix(in srgb, ${demo.accent} 80%, var(--crm-text))` }}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isLive ? 'animate-pulse' : ''}`}
        style={{ backgroundColor: demo.accent }}
      />
      {isLive ? 'Live Site' : 'Interactive'}
    </span>
  );
}

export default function DemoShowcaseCard({
  demo,
  index,
  variant,
  industryIcon,
  onSelect,
  onHoverChange,
  onDelete
}: DemoShowcaseCardProps) {
  const isCustom = demo.id.startsWith('custom-demo-');
  const jury = getDemoJuryMetrics(demo.num);

  /* ─────────────────────────────────────────────────────────────
     VARIANT 1: AWWWARDS NOMINEES INDEX ROW (CURSOR PREVIEW TRIGGER)
  ───────────────────────────────────────────────────────────── */
  if (variant === 'list') {
    return (
      <motion.article
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: Math.min(index * 0.025, 0.25) }}
        onClick={() => onSelect(demo)}
        onMouseEnter={() => onHoverChange?.(demo)}
        onMouseLeave={() => onHoverChange?.(null)}
        className="group relative border-b last:border-b-0 border-[var(--crm-border)] py-4 sm:py-5 px-3 sm:px-6 flex flex-col md:grid md:grid-cols-[64px_minmax(220px,1.6fr)_165px_150px_82px_auto] md:items-center gap-3 sm:gap-5 cursor-pointer transition-colors duration-300 hover:bg-[var(--crm-surface-elevated)]/65"
      >
        <div
          className="pointer-events-none absolute left-0 top-0 bottom-0 w-[2px] scale-y-0 group-hover:scale-y-100 origin-center transition-transform duration-300"
          style={{ backgroundColor: demo.accent }}
        />

        {/* Index */}
        <div className="flex items-center justify-between md:justify-start gap-2">
          <span
            className="font-mono text-xs font-bold tracking-widest transition-colors"
            style={{ color: `color-mix(in srgb, ${demo.accent} 78%, var(--crm-text))` }}
          >
            [{demo.num}]
          </span>
          <span className="md:hidden">
            <ModeIndicator demo={demo} />
          </span>
        </div>

        {/* Title + Mobile Thumb + URL */}
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={demo.image}
            alt={demo.title}
            loading="lazy"
            className="md:hidden w-16 h-11 rounded-lg object-cover border border-[var(--crm-border)] shrink-0"
          />
          <div className="min-w-0 transition-transform duration-300 md:group-hover:translate-x-2">
            <h3 className="font-display text-lg sm:text-2xl font-bold uppercase tracking-tight text-[var(--crm-text)] group-hover:text-[var(--crm-accent)] transition-colors truncate">
              {demo.title}
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--crm-muted)] truncate mt-0.5">
              <span>{demo.displayUrl}</span>
              <span className="hidden sm:inline opacity-40">•</span>
              <span className="hidden sm:inline font-body opacity-80 truncate">{demo.subtitle}</span>
            </div>
          </div>
        </div>

        {/* Vertical */}
        <div className="hidden md:flex items-center gap-1.5 text-[11px] font-mono text-[var(--crm-muted)]">
          <span style={{ color: demo.accent }}>{industryIcon}</span>
          <span className="truncate">{demo.industry}</span>
        </div>

        {/* Metric */}
        <div
          className="hidden md:block font-mono text-[11px] font-semibold truncate"
          style={{ color: `color-mix(in srgb, ${demo.accent} 78%, var(--crm-text))` }}
        >
          {demo.highlight}
        </div>

        {/* Jury Score */}
        <div className="hidden md:flex items-center gap-1 font-mono text-xs font-bold text-[var(--crm-text)]">
          <Award className="w-3.5 h-3.5" style={{ color: demo.accent }} />
          <span>{jury.overall}</span>
        </div>

        {/* Actions */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-end gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={() => onSelect(demo)}
            className="inline-flex items-center gap-2 pl-3.5 pr-1.5 py-1.5 rounded-full border border-[var(--crm-border)] group-hover:border-transparent text-[11px] font-mono font-bold transition-all cursor-pointer text-[var(--crm-text)] group-hover:text-[#080808]"
            style={{
              backgroundColor: 'transparent'
            }}
          >
            <span className="relative z-10 flex items-center gap-2">
              <span className="group-hover:hidden">Launch</span>
              <span className="hidden group-hover:inline" style={{ color: demo.accent }}>
                Launch
              </span>
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-[#080808] transition-transform duration-300 group-hover:-rotate-45 group-hover:scale-110"
                style={{ backgroundColor: demo.accent }}
              >
                <ArrowRight className="w-3 h-3" />
              </span>
            </span>
          </button>

          {demo.url && (
            <a
              href={demo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-8 h-8 rounded-full border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] flex items-center justify-center text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors"
              title="Open Live Website"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}

          {isCustom && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(demo.id)}
              className="w-8 h-8 rounded-full border border-[var(--crm-border)] hover:border-red-500/50 flex items-center justify-center text-[var(--crm-muted)] hover:text-red-400 transition-colors cursor-pointer"
              title="Remove Custom Website"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </motion.article>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     VARIANT 2: FLAGSHIP / FULL AWWWARDS FEATURE ARCHITECTURE
  ───────────────────────────────────────────────────────────── */
  if (variant === 'flagship' || variant === 'full') {
    const colSpan = variant === 'full' ? 'lg:col-span-3' : 'lg:col-span-2';
    return (
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.25), ease: [0.16, 1, 0.3, 1] }}
        onMouseMove={handleSpotlightMove}
        onClick={() => onSelect(demo)}
        className={`${colSpan} group relative rounded-2xl border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] bg-[var(--crm-surface)]/92 backdrop-blur-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer transition-all duration-500 hover:-translate-y-1 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.85)]`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"
          style={{
            background: `radial-gradient(680px circle at var(--mx, 50%) var(--my, 50%), ${demo.accent}1A, transparent 52%)`
          }}
        />

        {/* Left 7 Cols: Viewfinder Stage */}
        <div className="lg:col-span-7 p-3 sm:p-3.5 flex flex-col gap-2.5 relative z-10">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="font-mono text-[11px] font-bold tracking-widest shrink-0"
                style={{ color: `color-mix(in srgb, ${demo.accent} 80%, var(--crm-text))` }}
              >
                [ {demo.num} ]
              </span>
              <span className="h-3 w-[1px] bg-[var(--crm-border)] shrink-0" />
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--crm-muted)] min-w-0">
                <Globe className="w-3 h-3 shrink-0" style={{ color: demo.accent }} />
                <span className="truncate">{demo.displayUrl}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--crm-bg)] border border-[var(--crm-border)] font-mono text-[9px] font-bold text-[var(--crm-text)]">
                <Award className="w-2.5 h-2.5" style={{ color: demo.accent }} />
                SOTD {jury.overall}
              </span>
              <ModeIndicator demo={demo} />
            </div>
          </div>

          <div className="relative flex-1 min-h-[250px] sm:min-h-[300px] lg:min-h-[340px] w-full rounded-xl overflow-hidden border border-[var(--crm-border-strong)]/60 bg-zinc-950">
            <img
              src={demo.image}
              alt={demo.title}
              loading="lazy"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
            />

            <ViewfinderBrackets accent={demo.accent} />

            {/* Subtle Diagonal Sheen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background: 'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 40%)'
              }}
            />

            {/* Subtle Bottom Fade ONLY */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
              style={{
                background: 'linear-gradient(to top, rgba(8,8,10,0.88) 0%, transparent 100%)'
              }}
            />

            {/* Bottom Corner Floating HUD */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-20">
              <div className="hidden sm:inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-black/75 border border-white/15 backdrop-blur-md font-mono text-[9px] text-white/90">
                <Sparkles className="w-2.5 h-2.5" style={{ color: demo.accent }} />
                <span>DES {jury.design}</span>
                <span className="opacity-35">•</span>
                <span>UX {jury.ux}</span>
                <span className="opacity-35">•</span>
                <span>DEV {jury.dev}</span>
              </div>

              <span
                className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider text-[#080808] shadow-xl translate-y-0.5 opacity-95 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300"
                style={{ backgroundColor: demo.accent }}
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Launch Stage</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Editorial Specs Column */}
        <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between relative z-10 border-t lg:border-t-0 lg:border-l border-[var(--crm-border)] bg-[var(--crm-surface-elevated)]/30">
          <div
            className="pointer-events-none select-none absolute -top-3 right-5 font-display text-7xl sm:text-8xl font-extrabold tracking-tighter opacity-[0.05] group-hover:opacity-[0.14] transition-opacity duration-500"
            style={{ color: demo.accent }}
          >
            {demo.num}
          </div>

          <div className="relative">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--crm-bg)] border border-[var(--crm-border)] font-mono text-[10px] uppercase tracking-wider text-[var(--crm-text)] mb-4">
              <span style={{ color: demo.accent }}>{industryIcon}</span>
              <span>{demo.industry}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight leading-[1.02] text-[var(--crm-text)] group-hover:text-[var(--crm-accent)] transition-colors">
              {demo.title}
            </h2>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--crm-muted)] mt-2">
              {demo.subtitle}
            </p>
            <p className="font-body text-xs sm:text-sm text-[var(--crm-muted)]/90 leading-relaxed mt-3.5">
              {demo.desc}
            </p>

            {/* Architectural Hairline Telemetry */}
            <div className="mt-5 grid grid-cols-2 border-y border-[var(--crm-border)] divide-x divide-[var(--crm-border)]">
              <div className="py-2.5 pr-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[var(--crm-muted)]">
                  Outcome Metric
                </div>
                <div
                  className="font-mono text-xs font-bold mt-0.5 truncate"
                  style={{ color: `color-mix(in srgb, ${demo.accent} 80%, var(--crm-text))` }}
                >
                  {demo.highlight}
                </div>
              </div>
              <div className="py-2.5 pl-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[var(--crm-muted)]">
                  Jury Score
                </div>
                <div className="font-display text-sm font-bold mt-0.5 text-[var(--crm-text)]">
                  {jury.overall} <span className="font-mono text-[10px] font-normal text-[var(--crm-muted)]">/ 10</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex flex-wrap gap-1.5 mb-5">
              {demo.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded border border-[var(--crm-border)] bg-[var(--crm-bg)] text-[9px] font-mono uppercase tracking-wider text-[var(--crm-muted)]"
                >
                  {t}
                </span>
              ))}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-2.5"
            >
              <button
                type="button"
                onClick={() => onSelect(demo)}
                className="inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider text-[#080808] transition-all cursor-pointer hover:brightness-110 shadow-lg"
                style={{ backgroundColor: demo.accent }}
              >
                <span>Open Interactive Preview</span>
                <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-rotate-45" />
                </span>
              </button>

              <div className="flex items-center gap-1.5">
                {demo.url && (
                  <a
                    href={demo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-full bg-[var(--crm-bg)] border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] flex items-center justify-center text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors"
                    title="Open Live Website"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
                {isCustom && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(demo.id)}
                    className="w-9 h-9 rounded-full bg-[var(--crm-bg)] border border-[var(--crm-border)] hover:border-red-500/50 flex items-center justify-center text-[var(--crm-muted)] hover:text-red-400 transition-colors cursor-pointer"
                    title="Remove Custom Website"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     VARIANT 3: AWWWARDS ARCHITECTURAL SHOWCASE CARD
  ───────────────────────────────────────────────────────────── */
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.03, 0.25), ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleSpotlightMove}
      onClick={() => onSelect(demo)}
      className="group relative rounded-2xl border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] bg-[var(--crm-surface)]/92 backdrop-blur-md overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1.5 shadow-[0_16px_42px_-24px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_42px_-24px_rgba(0,0,0,0.8)]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"
        style={{
          background: `radial-gradient(400px circle at var(--mx, 50%) var(--my, 50%), ${demo.accent}1A, transparent 58%)`
        }}
      />

      {/* Slim Editorial Top Hairline Strip */}
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2 relative z-10">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-mono text-[10px] font-bold tracking-widest shrink-0"
            style={{ color: `color-mix(in srgb, ${demo.accent} 80%, var(--crm-text))` }}
          >
            [ {demo.num} ]
          </span>
          <span className="text-[11px] font-mono text-[var(--crm-muted)] truncate">
            {demo.displayUrl}
          </span>
        </div>

        <ModeIndicator demo={demo} />
      </div>

      {/* Viewfinder Screen Stage */}
      <div className="px-3.5 relative z-10">
        <div className="relative aspect-[16/10] rounded-xl overflow-hidden border border-[var(--crm-border-strong)]/60 bg-zinc-950">
          <img
            src={demo.image}
            alt={demo.title}
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
          />

          <ViewfinderBrackets accent={demo.accent} />

          {/* Diagonal Specular Highlight */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              background: 'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 42%)'
            }}
          />

          {/* Bottom-Edge Gradient + Corner Pill Only */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{
              background: 'linear-gradient(to top, rgba(8,8,10,0.88) 0%, transparent 100%)'
            }}
          />

          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 z-20">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 border border-white/15 backdrop-blur-md font-mono text-[9px] font-bold text-white">
              <Award className="w-2.5 h-2.5" style={{ color: demo.accent }} />
              {jury.overall}
            </span>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[9px] font-bold uppercase tracking-wider text-[#080808] shadow-lg"
              style={{ backgroundColor: demo.accent }}
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>Preview</span>
            </span>
          </div>
        </div>
      </div>

      {/* Editorial Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between relative z-10">
        <div
          className="pointer-events-none select-none absolute top-2 right-4 font-display text-6xl font-extrabold tracking-tighter opacity-[0.04] group-hover:opacity-[0.14] transition-opacity duration-500"
          style={{ color: demo.accent }}
        >
          {demo.num}
        </div>

        <div className="relative">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--crm-muted)]">
              <span style={{ color: demo.accent }}>{industryIcon}</span>
              <span>{demo.industry}</span>
            </span>
            <span
              className="font-mono text-[10px] font-semibold truncate"
              style={{ color: `color-mix(in srgb, ${demo.accent} 80%, var(--crm-text))` }}
            >
              {demo.highlight}
            </span>
          </div>

          <h2 className="font-display text-xl font-bold uppercase tracking-tight leading-tight text-[var(--crm-text)] group-hover:text-[var(--crm-accent)] transition-colors pr-8">
            {demo.title}
          </h2>
          <p className="font-body text-xs text-[var(--crm-muted)] line-clamp-2 leading-relaxed mt-1.5 mb-4">
            {demo.desc}
          </p>
        </div>

        <div>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {demo.tags.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded border border-[var(--crm-border)] bg-[var(--crm-bg)] text-[9px] font-mono uppercase tracking-wider text-[var(--crm-muted)]"
              >
                {t}
              </span>
            ))}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-3 border-t border-[var(--crm-border)] flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => onSelect(demo)}
              className="inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-[var(--crm-surface-elevated)] hover:bg-[var(--crm-bg)] border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--crm-text)] transition-all cursor-pointer group/btn"
            >
              <span>Inspect</span>
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-[#080808] transition-transform duration-300 group-hover/btn:scale-105"
                style={{ backgroundColor: demo.accent }}
              >
                <ArrowRight className="w-3 h-3 transition-transform duration-300 group-hover:-rotate-45" />
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              {demo.url && (
                <a
                  href={demo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors"
                  title="Open Live Website"
                >
                  <span>Live</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
              {isCustom && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(demo.id)}
                  className="w-7 h-7 rounded-full border border-[var(--crm-border)] hover:border-red-500/50 flex items-center justify-center text-[var(--crm-muted)] hover:text-red-400 transition-colors cursor-pointer"
                  title="Remove Custom Website"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export type { WebsiteIndustry };
