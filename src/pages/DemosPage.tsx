import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform
} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ExternalLink,
  Globe,
  Hotel,
  HeartPulse,
  Layers,
  LayoutGrid,
  List,
  Monitor,
  MonitorPlay,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  TrendingUp,
  Utensils,
  X
} from 'lucide-react';
import SEO from '../components/SEO';
import DemosBackdrop from '../components/DemosBackdrop';
import { useTheme } from '../components/ThemeProvider';
import DemoShowcaseCard, { getDemoJuryMetrics } from '../components/DemoShowcaseCard';
import {
  fetchCustomDemosApi,
  createCustomDemoApi,
  deleteCustomDemoApi
} from '../utils/crmApi';
import {
  deleteDemoRtdb,
  fetchCustomDemosRtdb,
  RtdbSyncState,
  subscribeCustomDemosRtdb,
  syncDemosBatchRtdb,
  upsertDemoRtdb
} from '../utils/rtdbService';
import { deleteDemoFirestore, upsertDemoFirestore } from '../utils/firestoreService';
import { isRealtimeDbConfigured } from '../lib/firebaseConfig';
import {
  demosData,
  DemoItem,
  WEBSITE_INDUSTRIES,
  WebsiteIndustry
} from '../data/demosData';
import projCreative from '../assets/proj-creative.png';

const CUSTOM_WEBSITE_DEMOS_KEY = 'ep_website_demos_v1';

const INDUSTRY_ICONS: Record<WebsiteIndustry, React.ReactNode> = {
  'Hotels & Resorts': <Hotel className="w-3.5 h-3.5" />,
  Healthcare: <HeartPulse className="w-3.5 h-3.5" />,
  'Real Estate': <Building2 className="w-3.5 h-3.5" />,
  'Restaurants & Cafes': <Utensils className="w-3.5 h-3.5" />,
  'E-Commerce': <ShoppingBag className="w-3.5 h-3.5" />,
  'Corporate & Finance': <Briefcase className="w-3.5 h-3.5" />,
  'Creative & Agency': <Clapperboard className="w-3.5 h-3.5" />
};

const SHORT_INDUSTRY_LABELS: Record<WebsiteIndustry, string> = {
  'Hotels & Resorts': 'Hotels',
  Healthcare: 'Healthcare',
  'Real Estate': 'Real Estate',
  'Restaurants & Cafes': 'Dining',
  'E-Commerce': 'Commerce',
  'Corporate & Finance': 'Finance',
  'Creative & Agency': 'Studio'
};

function HeroTiltSpotlightDeck({
  slides,
  activeIdx,
  onSelectSlide,
  onLaunch
}: {
  slides: DemoItem[];
  activeIdx: number;
  onSelectSlide: (idx: number) => void;
  onLaunch: (demo: DemoItem) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const bgShiftX = useTransform(smoothX, [-0.5, 0.5], [18, -18]);
  const bgShiftY = useTransform(smoothY, [-0.5, 0.5], [14, -14]);
  const phoneShiftX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const phoneShiftY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);

  useEffect(() => {
    if (isHovered || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      onSelectSlide((activeIdx + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isHovered, slides.length, activeIdx, onSelectSlide]);

  const current = slides[activeIdx % Math.max(1, slides.length)];
  if (!current) return null;
  const jury = getDemoJuryMetrics(current.num);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ perspective: 1350 }}
      className="relative py-3 sm:pl-9"
    >
      {/* Back Plane (-Z): Drifting Giant Index & Orbital Halo */}
      <motion.div
        style={{ x: bgShiftX, y: bgShiftY }}
        className="pointer-events-none select-none hidden sm:flex items-center justify-center absolute -top-6 -right-3 -z-10"
      >
        <span
          className="font-display text-[130px] font-black leading-none tracking-tighter opacity-[0.07] dark:opacity-[0.09] transition-colors duration-500"
          style={{ color: current.accent }}
        >
          {current.num}
        </span>
      </motion.div>

      <div
        className="hidden sm:block absolute inset-3 translate-x-3 translate-y-3 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)]/45 -z-10 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 80% 20%, ${current.accent}24, transparent 65%)`
        }}
      />

      {/* Mid Plane (0 Z): Main Interactive Browser Stage */}
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        onClick={() => onLaunch(current)}
        className="group relative rounded-2xl border border-[var(--crm-border-strong)]/80 bg-[var(--crm-surface)]/92 backdrop-blur-md overflow-hidden cursor-pointer shadow-[0_24px_65px_-22px_rgba(15,23,42,0.18)] dark:shadow-[0_28px_75px_-24px_rgba(0,0,0,0.85)] transition-all duration-300"
      >
        {/* Top Animated Countdown Progress Beam */}
        <div className="h-[2.5px] w-full bg-[var(--crm-border)]/40 overflow-hidden">
          <motion.div
            key={`${current.id}-${isHovered ? 'paused' : 'run'}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: isHovered ? 0.35 : 1 }}
            transition={{ duration: isHovered ? 0.3 : 5.4, ease: 'linear' }}
            style={{ backgroundColor: current.accent, transformOrigin: 'left' }}
            className="h-full w-full"
          />
        </div>

        {/* Dynamic Glare Overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20"
          style={{
            background: `radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), ${current.accent}22, transparent 52%)`
          }}
        />

        {/* Chrome Header */}
        <div className="px-4 py-2.5 border-b border-[var(--crm-border)] flex items-center justify-between gap-2 bg-[var(--crm-surface-elevated)]/70 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase tracking-wider border shrink-0"
              style={{
                color: `color-mix(in srgb, ${current.accent} 80%, var(--crm-text))`,
                borderColor: `${current.accent}42`,
                backgroundColor: `${current.accent}14`
              }}
            >
              <Award className="w-2.5 h-2.5" />
              <span>SOTD {jury.overall}</span>
            </span>
            <span className="font-mono text-[10px] text-[var(--crm-muted)] truncate">
              {current.displayUrl}
            </span>
          </div>

          <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
            {slides.map((slide, sIdx) => {
              const isActive = sIdx === activeIdx % slides.length;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => onSelectSlide(sIdx)}
                  className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold border transition-all cursor-pointer ${
                    isActive
                      ? 'text-[#080808] border-transparent'
                      : 'bg-[var(--crm-bg)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                  }`}
                  style={isActive ? { backgroundColor: slide.accent } : undefined}
                  title={`Spotlight ${slide.title}`}
                >
                  {slide.num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Unobstructed Desktop Viewport Stage */}
        <div className="p-2.5 sm:p-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.015 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-44 sm:h-52 rounded-xl overflow-hidden bg-zinc-950 border border-[var(--crm-border)]"
            >
              <img
                src={current.image}
                alt={current.title}
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </motion.div>
          </AnimatePresence>

          {/* Footer Meta & CTA Below Image */}
          <div className="pt-3 px-1 sm:pl-12 pb-0.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] truncate">
                <span style={{ color: `color-mix(in srgb, ${current.accent} 80%, var(--crm-text))` }}>
                  {current.industry} • {current.highlight}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[var(--crm-text)] leading-tight truncate mt-0.5">
                {current.title}
              </h2>
            </div>

            <span
              className="inline-flex items-center gap-2 pl-3.5 pr-1.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider text-[#080808] shrink-0 group-hover:scale-105 transition-transform shadow-xl"
              style={{ backgroundColor: current.accent }}
            >
              <span>Inspect</span>
              <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center">
                <ArrowRight className="w-3 h-3 transition-transform duration-300 group-hover:-rotate-45" />
              </span>
            </span>
          </div>
        </div>
      </motion.div>

      {/* Foreground Plane (+Z): Interactive Parallax Mobile Companion Frame */}
      <motion.div
        style={{ x: phoneShiftX, y: phoneShiftY }}
        onClick={() => onLaunch(current)}
        className="hidden sm:flex flex-col absolute -bottom-3 -left-1 w-[74px] h-[140px] rounded-[18px] p-1 border-[2px] border-[#2e2e36] bg-[#0a0a0d] shadow-[0_24px_48px_rgba(0,0,0,0.65)] z-30 cursor-pointer overflow-hidden"
        title={`Open Mobile + Desktop Simulation for ${current.title}`}
      >
        <div className="flex justify-center pt-0.5 pb-1 shrink-0">
          <span className="w-7 h-1.5 rounded-full bg-[#24242b]" />
        </div>
        <div className="relative flex-1 rounded-[12px] overflow-hidden bg-zinc-950 border border-white/10">
          <AnimatePresence mode="wait">
            <motion.img
              key={`mob-${current.id}`}
              src={current.image}
              alt={`${current.title} Mobile Preview`}
              initial={{ opacity: 0.4, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.4 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full object-cover object-top"
            />
          </AnimatePresence>
        </div>
        <div className="flex justify-center pt-1 pb-0.5 shrink-0">
          <span className="w-6 h-0.5 rounded-full bg-white/30" />
        </div>
      </motion.div>
    </div>
  );
}

function getCardVariant(
  idx: number,
  total: number,
  layoutMode: 'showcase' | 'grid' | 'list'
): 'standard' | 'flagship' | 'full' | 'list' {
  if (layoutMode === 'list') return 'list';
  if (layoutMode === 'grid') return 'standard';
  if (total === 1) return 'full';
  if (total === 2) return 'standard';
  if (total === 15) return idx === 0 || idx === 8 || idx === 14 ? 'flagship' : 'standard';
  if (total >= 4 && total % 3 === 2) return idx === 0 ? 'flagship' : 'standard';
  if (total >= 4 && total % 3 === 1) return idx === 0 || idx === total - 1 ? 'flagship' : 'standard';
  return 'standard';
}

export default function DemosPage() {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [customDemos, setCustomDemos] = useState<DemoItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_WEBSITE_DEMOS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedIndustry, setSelectedIndustry] = useState<'All' | WebsiteIndustry>('All');
  const [liveOnly, setLiveOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<'showcase' | 'grid' | 'list'>('showcase');
  const [activeDemo, setActiveDemo] = useState<DemoItem | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [rtdbStatus, setRtdbStatus] = useState<'connected' | 'locked' | 'ready' | 'unconfigured'>(() =>
    isRealtimeDbConfigured() ? 'ready' : 'unconfigured'
  );
  const [demoToast, setDemoToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const rtdbHadDemosRef = useRef(false);
  const customDemosRef = useRef<DemoItem[]>(customDemos);
  customDemosRef.current = customDemos;

  const showDemoToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setDemoToast({ message, type });
    setTimeout(() => {
      setDemoToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const applyDemoRtdbState = (state: RtdbSyncState) => {
    if (state === 'connected') setRtdbStatus('connected');
    else if (state === 'locked') setRtdbStatus('locked');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const typing =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT';

      if (e.key === '/' && !activeDemo && !isCreateOpen && !typing) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        (e.key === 'd' || e.key === 'D') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !activeDemo &&
        !isCreateOpen &&
        !typing
      ) {
        e.preventDefault();
        moodBtnRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDemo, isCreateOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_WEBSITE_DEMOS_KEY, JSON.stringify(customDemos));
    } catch {
      // ignore storage quota
    }
  }, [customDemos]);

  useEffect(() => {
    let cancelled = false;
    fetchCustomDemosApi()
      .then((serverDemos) => {
        if (cancelled) return;
        if (serverDemos.length > 0) {
          setCustomDemos(serverDemos);
          void syncDemosBatchRtdb(serverDemos).then((state) => {
            if (!cancelled) applyDemoRtdbState(state);
          });
          return;
        }
        return fetchCustomDemosRtdb().then((rtdbRes) => {
          if (cancelled) return;
          applyDemoRtdbState(rtdbRes.state);
          if (rtdbRes.state === 'connected' && rtdbRes.demos.length > 0) {
            rtdbHadDemosRef.current = true;
            setCustomDemos(rtdbRes.demos);
            rtdbRes.demos.forEach((d) => {
              void createCustomDemoApi(d).catch(() => {});
            });
          } else if (customDemosRef.current.length > 0) {
            customDemosRef.current.forEach((d) => {
              void createCustomDemoApi(d).catch(() => {});
            });
            void syncDemosBatchRtdb(customDemosRef.current).then((state) => {
              if (!cancelled) applyDemoRtdbState(state);
            });
          }
        });
      })
      .catch(() => {
        // Offline / static hosting fallback: sync with Firebase Realtime Database
        void fetchCustomDemosRtdb().then((rtdbRes) => {
          if (cancelled) return;
          applyDemoRtdbState(rtdbRes.state);
          if (rtdbRes.state === 'connected' && rtdbRes.demos.length > 0) {
            rtdbHadDemosRef.current = true;
            setCustomDemos(rtdbRes.demos);
          } else if (rtdbRes.state === 'connected' && customDemosRef.current.length > 0) {
            void syncDemosBatchRtdb(customDemosRef.current).then((state) => {
              if (!cancelled) applyDemoRtdbState(state);
            });
          }
        });
      });

    const unsubscribeDemos = subscribeCustomDemosRtdb(
      (remoteDemos) => {
        if (cancelled) return;
        setRtdbStatus('connected');
        if (remoteDemos.length > 0) {
          rtdbHadDemosRef.current = true;
          setCustomDemos(remoteDemos);
        } else if (rtdbHadDemosRef.current) {
          rtdbHadDemosRef.current = false;
          setCustomDemos([]);
        }
      },
      (status) => {
        if (!cancelled) applyDemoRtdbState(status);
      }
    );

    return () => {
      cancelled = true;
      unsubscribeDemos();
    };
  }, []);

  const allDemos = useMemo(() => [...customDemos, ...demosData], [customDemos]);

  const heroSpotlightSlides = useMemo(() => {
    const picks = allDemos.filter((d) =>
      [
        'rajputana-hotel-website',
        'shree-kalyan-website',
        'lumina-agency-website',
        'saffron-table-website',
        'urbantheka-ecommerce-website'
      ].includes(d.id)
    );
    return picks.length > 0 ? picks : allDemos.slice(0, 5);
  }, [allDemos]);

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [hoveredIndexDemo, setHoveredIndexDemo] = useState<DemoItem | null>(null);
  const coordRef = useRef<HTMLSpanElement>(null);

  const { theme, toggleTheme, isAnimating } = useTheme();
  const isDarkMood = theme === 'dark';
  const moodBtnRef = useRef<HTMLButtonElement>(null);

  const handleHeroMoodTurn = () => {
    if (isAnimating) return;
    if (moodBtnRef.current) {
      const rect = moodBtnRef.current.getBoundingClientRect();
      toggleTheme(rect.left + rect.width / 2, rect.top + rect.height / 2);
    } else {
      toggleTheme(window.innerWidth * 0.4, 160);
    }
  };

  const activeSpotlight = heroSpotlightSlides[heroSlideIdx % Math.max(1, heroSpotlightSlides.length)];
  const activeAmbientAccent = activeSpotlight?.accent || '#00D6A0';

  useEffect(() => {
    const onPointerCoord = (e: MouseEvent) => {
      if (coordRef.current) {
        coordRef.current.textContent = `X:${String(Math.round(e.clientX)).padStart(4, '0')} Y:${String(
          Math.round(e.clientY)
        ).padStart(4, '0')}`;
      }
    };
    window.addEventListener('mousemove', onPointerCoord, { passive: true });
    return () => window.removeEventListener('mousemove', onPointerCoord);
  }, []);

  const cursorX = useMotionValue(-300);
  const cursorY = useMotionValue(-300);
  const smoothCursorX = useSpring(cursorX, { stiffness: 420, damping: 32, mass: 0.25 });
  const smoothCursorY = useSpring(cursorY, { stiffness: 420, damping: 32, mass: 0.25 });

  useEffect(() => {
    if (layoutMode !== 'list') {
      setHoveredIndexDemo(null);
      return;
    }
    const onMove = (e: MouseEvent) => {
      cursorX.set(e.clientX + 24);
      cursorY.set(Math.max(24, Math.min(window.innerHeight - 230, e.clientY - 95)));
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [layoutMode, cursorX, cursorY]);

  const filteredDemos = useMemo(() => {
    return allDemos.filter((d) => {
      if (selectedIndustry !== 'All' && d.industry !== selectedIndustry) return false;
      if (liveOnly && d.mode !== 'live-url') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.title.toLowerCase().includes(q) ||
          d.subtitle.toLowerCase().includes(q) ||
          d.industry.toLowerCase().includes(q) ||
          d.displayUrl.toLowerCase().includes(q) ||
          d.desc.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [allDemos, selectedIndustry, liveOnly, searchQuery]);

  const hasFilters = selectedIndustry !== 'All' || liveOnly || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedIndustry('All');
    setLiveOnly(false);
    setSearchQuery('');
  };

  const handleCreateCustomDemo = (demo: DemoItem) => {
    setCustomDemos((prev) => [demo, ...prev]);
    setIsCreateOpen(false);
    setActiveDemo(demo);
    void createCustomDemoApi(demo).catch(() => {
      void upsertDemoFirestore(demo);
    });
    void upsertDemoRtdb(demo).then((state) => {
      applyDemoRtdbState(state);
      if (state === 'connected') {
        rtdbHadDemosRef.current = true;
        showDemoToast(`Published "${demo.title}" & synced to Firebase RTDB.`, 'success');
      } else if (state === 'locked') {
        showDemoToast(
          `Added "${demo.title}" locally — publish RTDB Rules in Firebase Console to sync live.`,
          'error'
        );
      } else {
        showDemoToast(`Published "${demo.title}" locally.`, 'info');
      }
    });
  };

  const handleDeleteCustomDemo = (id: string) => {
    const target = customDemos.find((d) => d.id === id);
    setCustomDemos((prev) => prev.filter((d) => d.id !== id));
    if (activeDemo?.id === id) setActiveDemo(null);
    void deleteCustomDemoApi(id).catch(() => {
      void deleteDemoFirestore(id);
    });
    void deleteDemoRtdb(id).then((state) => {
      applyDemoRtdbState(state);
      if (state === 'connected') {
        showDemoToast(`Removed "${target?.title || 'demo'}" from Firebase RTDB.`, 'info');
      }
    });
  };

  const activeModalList = filteredDemos.length > 0 ? filteredDemos : allDemos;
  const activeDemoIndex = activeDemo
    ? activeModalList.findIndex((d) => d.id === activeDemo.id)
    : -1;

  const navigateModalDemo = (dir: -1 | 1) => {
    if (activeModalList.length === 0 || activeDemoIndex === -1) return;
    const nextIdx = (activeDemoIndex + dir + activeModalList.length) % activeModalList.length;
    setActiveDemo(activeModalList[nextIdx]);
  };

  return (
    <div className="min-h-screen pt-24 md:pt-28 pb-20 px-4 sm:px-6 md:px-10 max-w-[1460px] mx-auto relative text-[var(--crm-text)]">
      <SEO
        title="Website Demos & Industry Showcase | Executive Plans"
        description="Browse live website demos across Hotels & Resorts, Healthcare, Real Estate, Restaurants, E-Commerce, Corporate Finance, and Creative Studios."
      />

      {/* Interactive Canvas Magnetic Particle Grid + Morphing Accent Aurora */}
      <DemosBackdrop accentColor={activeAmbientAccent} />

      {/* ── INTERACTIVE MULTI-PLANE AWWWARDS HERO + FILMSTRIP SCRUBBER ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-10 items-center mb-5 pb-4">
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between sm:justify-start gap-3 flex-wrap mb-4">
            <Link
              to="/#services"
              className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors group"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
              <span>Capabilities</span>
            </Link>
            <span className="h-3 w-[1px] bg-[var(--crm-border)] hidden sm:block" />
            <div className="flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse transition-colors duration-500"
                style={{ backgroundColor: activeAmbientAccent }}
              />
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors duration-500"
                style={{ color: `color-mix(in srgb, ${activeAmbientAccent} 80%, var(--crm-text))` }}
              >
                04 • Awwwards Craft Archive
              </span>
            </div>
            <span className="h-3 w-[1px] bg-[var(--crm-border)] hidden md:block" />
            <span
              ref={coordRef}
              className="hidden md:inline-block font-mono text-[9px] tracking-[0.18em] text-[var(--crm-muted)] opacity-75 px-2 py-0.5 rounded bg-[var(--crm-surface)]/80 border border-[var(--crm-border)] backdrop-blur-sm"
            >
              X:0720 Y:0340
            </span>

            <button
              ref={moodBtnRef}
              type="button"
              onClick={handleHeroMoodTurn}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--crm-surface)]/90 hover:bg-[var(--crm-surface-elevated)] border border-[var(--crm-border-strong)]/70 text-[9px] font-mono font-bold uppercase tracking-[0.16em] text-[var(--crm-text)] transition-transform cursor-pointer backdrop-blur-sm shadow-sm hover:scale-[1.03] active:scale-95"
              title={isDarkMood ? 'Dark Noir active — Switch to Daylight (D)' : 'Daylight Atelier active — Switch to Dark (D)'}
            >
              <span className="inline-flex items-center">
                {isDarkMood ? (
                  <Moon className="w-3 h-3 text-[#00D6A0]" />
                ) : (
                  <Sun className="w-3 h-3 text-amber-500" />
                )}
              </span>
              <span>{isDarkMood ? 'Noir Dark' : 'Atelier Light'}</span>
            </button>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl xl:text-[4.65rem] font-bold uppercase tracking-tight leading-[0.89] text-[var(--crm-text)]">
            <span className="block overflow-hidden">
              <motion.span
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="block"
              >
                CUSTOM{' '}
                <span style={{ WebkitTextStroke: '1.5px var(--text-primary)', color: 'transparent' }}>
                  WEBSITE
                </span>
              </motion.span>
            </span>
            <span className="flex items-center gap-4 overflow-hidden mt-1">
              <motion.span
                initial={{ width: 0 }}
                animate={{ width: '3.75rem' }}
                transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="h-[3.5px] hidden sm:block shrink-0 transition-colors duration-500"
                style={{ backgroundColor: activeAmbientAccent }}
              />
              <motion.span
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="block"
              >
                SHOWCASE
              </motion.span>
            </span>
          </h1>

          <p className="font-body text-sm text-[var(--crm-muted)] max-w-xl mt-3.5 leading-relaxed">
            Interactive live hospitality platforms, healthcare systems, and real estate flagships engineered to convert. Move across the canvas or pick any build below.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--crm-surface)]/90 hover:bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] hover:border-[var(--crm-border-strong)] text-xs font-mono font-semibold uppercase tracking-wider text-[var(--crm-text)] transition-colors cursor-pointer backdrop-blur-sm"
            >
              <Plus className="w-3.5 h-3.5 text-[#00D6A0]" />
              <span>Add Demo</span>
            </button>

            {rtdbStatus !== 'unconfigured' && (
              <button
                type="button"
                onClick={() => {
                  if (customDemosRef.current.length === 0) {
                    void fetchCustomDemosRtdb().then((res) => {
                      applyDemoRtdbState(res.state);
                      if (res.state === 'connected') {
                        if (res.demos.length > 0) setCustomDemos(res.demos);
                        showDemoToast(
                          `Firebase RTDB live (${res.demos.length} custom demo${res.demos.length === 1 ? '' : 's'}).`,
                          'success'
                        );
                      } else if (res.state === 'locked') {
                        showDemoToast(
                          'Realtime Database rules locked — paste & publish complete RTDB Rules in Firebase Console.',
                          'error'
                        );
                      }
                    });
                    return;
                  }
                  void syncDemosBatchRtdb(customDemosRef.current).then((state) => {
                    applyDemoRtdbState(state);
                    if (state === 'connected') {
                      showDemoToast(`Synced ${customDemosRef.current.length} custom demos to Firebase RTDB.`, 'success');
                    } else if (state === 'locked') {
                      showDemoToast(
                        'Realtime Database rules locked — paste & publish complete RTDB Rules in Firebase Console.',
                        'error'
                      );
                    }
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  rtdbStatus === 'connected'
                    ? 'bg-[#F5B51B]/10 border-[#F5B51B]/35 text-[#F5B51B]'
                    : rtdbStatus === 'locked'
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                    : 'bg-[var(--crm-surface)]/80 border-[var(--crm-border)] text-[var(--crm-muted)]'
                }`}
                title="Check or re-sync custom website demos with Firebase Realtime Database"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    rtdbStatus === 'connected'
                      ? 'bg-[#F5B51B] animate-pulse'
                      : rtdbStatus === 'locked'
                      ? 'bg-amber-400'
                      : 'bg-[#00D6A0]'
                  }`}
                />
                <span>
                  {rtdbStatus === 'connected'
                    ? 'RTDB Live'
                    : rtdbStatus === 'locked'
                    ? 'RTDB Rules Locked'
                    : 'Firebase Ready'}
                </span>
              </button>
            )}

            <Link
              to="/services/websites"
              className="group/cta inline-flex items-center gap-2.5 pl-5 pr-1.5 py-1.5 rounded-full bg-[#00D6A0] hover:brightness-110 text-[#080808] text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-[0_10px_28px_-10px_#00D6A0]"
            >
              <span>Website Packages</span>
              <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/cta:-rotate-45" />
              </span>
            </Link>

            <div className="hidden xl:flex items-center gap-3 ml-1 pl-4 border-l border-[var(--crm-border)] font-mono text-[10px] uppercase tracking-widest text-[var(--crm-muted)]">
              <span>
                <strong className="text-[var(--crm-text)]">{allDemos.length}</strong> Sites
              </span>
              <span>•</span>
              <span>
                <strong className="text-[var(--crm-text)]">{WEBSITE_INDUSTRIES.length}</strong> Industries
              </span>
            </div>
          </div>

          {/* Interactive Hero Spotlight Filmstrip Switcher */}
          <div className="mt-5 pt-4 border-t border-[var(--crm-border)]/70">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--crm-muted)]">
                Hover or click to switch live stage &amp; ambient mood
              </span>
              <span
                className="font-mono text-[9px] font-bold uppercase tracking-wider"
                style={{ color: `color-mix(in srgb, ${activeAmbientAccent} 80%, var(--crm-text))` }}
              >
                Active: [{activeSpotlight?.num}] {activeSpotlight?.title}
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {heroSpotlightSlides.map((slide, idx) => {
                const isActive = idx === heroSlideIdx % heroSpotlightSlides.length;
                return (
                  <button
                    key={`strip-${slide.id}`}
                    type="button"
                    onMouseEnter={() => setHeroSlideIdx(idx)}
                    onClick={() => setHeroSlideIdx(idx)}
                    className={`group/thumb flex items-center gap-2 p-1.5 pr-3 rounded-xl border transition-all cursor-pointer shrink-0 backdrop-blur-sm ${
                      isActive
                        ? 'bg-[var(--crm-surface)] border-[var(--crm-border-strong)] shadow-lg'
                        : 'bg-[var(--crm-surface)]/55 border-[var(--crm-border)]/70 opacity-70 hover:opacity-100'
                    }`}
                    style={isActive ? { borderColor: `${slide.accent}88` } : undefined}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-10 h-7 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                    <div className="text-left min-w-0">
                      <div
                        className="font-mono text-[8px] font-bold uppercase tracking-wider leading-none"
                        style={{ color: `color-mix(in srgb, ${slide.accent} 80%, var(--crm-text))` }}
                      >
                        [{slide.num}]
                      </div>
                      <div className="font-display text-[11px] font-bold text-[var(--crm-text)] truncate max-w-[96px] mt-0.5">
                        {slide.title.split(' ')[0]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Multi-Plane 3D Parallax Spotlight + Mobile Companion */}
        <div className="lg:col-span-5">
          <HeroTiltSpotlightDeck
            slides={heroSpotlightSlides}
            activeIdx={heroSlideIdx}
            onSelectSlide={setHeroSlideIdx}
            onLaunch={setActiveDemo}
          />
        </div>
      </div>

      {/* ── CLICKABLE KINETIC CAPABILITIES TICKER RIBBON ── */}
      <div className="relative w-full overflow-hidden border-t border-[var(--crm-border)]/70 py-2.5 bg-[var(--crm-surface)]/40 backdrop-blur-sm rounded-t-xl">
        <div className="flex w-max marquee-track hover:[animation-play-state:paused]" style={{ animationDuration: '42s' }}>
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 pr-6">
              {WEBSITE_INDUSTRIES.map((ind) => (
                <button
                  key={`${dup}-${ind}`}
                  type="button"
                  onClick={() => setSelectedIndustry(ind)}
                  className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span style={{ color: activeAmbientAccent }}>✦</span>
                  <span>{ind}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── SLIM ARCHITECTURAL FILTER RAIL (ZERO CLIPPING) ── */}
      <div className="border-y border-[var(--crm-border)] py-3 mb-7 flex flex-col gap-2.5">
        {/* Category Tabs Strip (All 8 Fit Cleanly on Desktop, Scroll Cleanly on Mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedIndustry('All')}
            className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              selectedIndustry === 'All'
                ? 'text-[#080808] font-bold'
                : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
            }`}
          >
            {selectedIndustry === 'All' && (
              <motion.span
                layoutId="activeIndustryPill"
                transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }}
                className="absolute inset-0 rounded-full bg-[#00D6A0] shadow-[0_4px_16px_-4px_#00D6A0]"
              />
            )}
            <Globe className="w-3 h-3 relative z-10" />
            <span className="relative z-10">All</span>
            <span className="relative z-10 opacity-75 text-[10px]">({allDemos.length})</span>
          </button>

          {WEBSITE_INDUSTRIES.map((ind) => {
            const count = allDemos.filter((d) => d.industry === ind).length;
            const active = selectedIndustry === ind;
            return (
              <button
                key={ind}
                type="button"
                onClick={() => setSelectedIndustry(active ? 'All' : ind)}
                title={ind}
                className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  active
                    ? 'text-[#080808] font-bold'
                    : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeIndustryPill"
                    transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }}
                    className="absolute inset-0 rounded-full bg-[#00D6A0] shadow-[0_4px_16px_-4px_#00D6A0]"
                  />
                )}
                <span className="relative z-10 flex items-center">{INDUSTRY_ICONS[ind]}</span>
                <span className="relative z-10">{SHORT_INDUSTRY_LABELS[ind]}</span>
                <span className="relative z-10 opacity-70 text-[10px]">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search + Live Filter + Layout Mode Strip */}
        <div className="pt-2.5 border-t border-[var(--crm-border)]/70 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[220px]">
            <div className="relative flex-1 sm:max-w-xs min-w-[180px]">
              <Search className="w-3 h-3 text-[var(--crm-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search website, hotel, URL..."
                className="w-full pl-8 pr-9 py-1.5 rounded-full bg-[var(--crm-surface)] border border-[var(--crm-border)] focus:border-[#00D6A0] text-[11px] font-mono text-[var(--crm-text)] placeholder-[var(--crm-muted)] outline-none transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-mono text-[var(--crm-muted)] bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] rounded absolute right-2 top-1/2 -translate-y-1/2">
                  /
                </kbd>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLiveOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-full border text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                liveOnly
                  ? 'bg-[#00D6A0]/15 border-[#00D6A0]/50 text-[#00D6A0] font-bold'
                  : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
              }`}
              title="Show only deployed live client websites"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  liveOnly ? 'bg-[#00D6A0] animate-pulse' : 'bg-[var(--crm-muted)]'
                }`}
              />
              <span>Live Hosted</span>
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-1.5 rounded-full border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-mono uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
                title="Reset Filters"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline font-mono text-[10px] uppercase tracking-wider text-[var(--crm-muted)]">
              <strong className="text-[var(--crm-text)]">{filteredDemos.length}</strong> / {allDemos.length} Sites
            </span>

            <div className="flex items-center rounded-full bg-[var(--crm-surface)] p-0.5 border border-[var(--crm-border)] text-[10px] font-mono uppercase tracking-wider">
              <button
                type="button"
                onClick={() => setLayoutMode('showcase')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  layoutMode === 'showcase'
                    ? 'bg-[#00D6A0] text-[#080808] font-bold'
                    : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                }`}
                title="Bespoke Asymmetric Showcase Layout"
              >
                <Layers className="w-3 h-3" />
                <span>Showcase</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-[#00D6A0] text-[#080808] font-bold'
                    : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                }`}
                title="Uniform Grid Layout"
              >
                <LayoutGrid className="w-3 h-3" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  layoutMode === 'list'
                    ? 'bg-[#00D6A0] text-[#080808] font-bold'
                    : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                }`}
                title="Awwwards Editorial Index View (Hover for Live Cursor Preview)"
              >
                <List className="w-3 h-3" />
                <span>Index</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── CUSTOM ARCHITECTURAL SHOWCASE DISPLAY ── */}
      {filteredDemos.length === 0 ? (
        <div className="py-20 px-6 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] text-center flex flex-col items-center">
          <MonitorPlay className="w-10 h-10 text-[var(--crm-muted)] mb-3 opacity-60" />
          <h3 className="font-display text-xl font-bold uppercase text-[var(--crm-text)]">
            No Website Demos Match
          </h3>
          <p className="font-body text-xs md:text-sm text-[var(--crm-muted)] mt-1 mb-5">
            Reset filters or publish a new website demo card directly.
          </p>
          <div className="flex gap-2.5 flex-wrap justify-center">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-[#00D6A0] text-[#080808] text-xs font-mono font-bold uppercase tracking-wider cursor-pointer"
            >
              Show All Websites
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-xs font-mono font-semibold uppercase tracking-wider text-[var(--crm-text)] cursor-pointer"
            >
              + Add Website Demo
            </button>
          </div>
        </div>
      ) : layoutMode === 'list' ? (
        <div className="relative rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] overflow-hidden">
          {/* Index Column Table Header */}
          <div className="hidden md:grid md:grid-cols-[64px_minmax(220px,1.6fr)_165px_150px_82px_auto] items-center gap-5 px-6 py-3 border-b border-[var(--crm-border)] bg-[var(--crm-surface-elevated)]/60 font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--crm-muted)]">
            <span>Index</span>
            <span>Website &amp; Domain</span>
            <span>Industry</span>
            <span>Impact</span>
            <span>Jury</span>
            <span className="text-right">Action</span>
          </div>

          {filteredDemos.map((demo, idx) => (
            <DemoShowcaseCard
              key={demo.id}
              demo={demo}
              index={idx}
              variant="list"
              industryIcon={INDUSTRY_ICONS[demo.industry]}
              onSelect={setActiveDemo}
              onHoverChange={setHoveredIndexDemo}
              onDelete={handleDeleteCustomDemo}
            />
          ))}

          {/* Signature Awwwards Floating Cursor Thumbnail */}
          <AnimatePresence>
            {hoveredIndexDemo && (
              <motion.div
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                style={{ x: smoothCursorX, y: smoothCursorY }}
                className="pointer-events-none fixed top-0 left-0 z-50 hidden md:block w-[300px] rounded-2xl border border-[var(--crm-border-strong)] bg-[#0b0b0e]/95 shadow-[0_32px_80px_rgba(0,0,0,0.9)] overflow-hidden"
              >
                <div className="h-[2px] w-full" style={{ backgroundColor: hoveredIndexDemo.accent }} />
                <div className="relative h-44 bg-zinc-950 overflow-hidden">
                  <img
                    src={hoveredIndexDemo.image}
                    alt={hoveredIndexDemo.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-t border-white/10">
                  <div className="min-w-0">
                    <div
                      className="font-mono text-[9px] uppercase tracking-wider truncate"
                      style={{ color: hoveredIndexDemo.accent }}
                    >
                      [{hoveredIndexDemo.num}] {hoveredIndexDemo.industry}
                    </div>
                    <div className="font-display text-xs font-bold text-white truncate">
                      {hoveredIndexDemo.title}
                    </div>
                  </div>
                  <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-white/10 text-white shrink-0">
                    {getDemoJuryMetrics(hoveredIndexDemo.num).overall}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            layoutMode === 'showcase' && filteredDemos.length === 2
              ? 'md:grid-cols-2 lg:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {filteredDemos.map((demo, idx) => (
            <DemoShowcaseCard
              key={demo.id}
              demo={demo}
              index={idx}
              variant={getCardVariant(idx, filteredDemos.length, layoutMode)}
              industryIcon={INDUSTRY_ICONS[demo.industry]}
              onSelect={setActiveDemo}
              onDelete={handleDeleteCustomDemo}
            />
          ))}
        </div>
      )}

      {/* ── AWWWARDS LIQUID-FILL AGENCY CLOSING CTA ── */}
      <div className="mt-20 pt-14 border-t border-[var(--crm-border)] flex flex-col md:flex-row items-center justify-between gap-8">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--crm-accent)]">
            Ready For Your Launch?
          </span>
          <h3 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-[0.95] text-[var(--crm-text)] mt-2">
            Commission A{' '}
            <span style={{ WebkitTextStroke: '1px var(--text-primary)', color: 'transparent' }}>
              Flagship
            </span>{' '}
            Site
          </h3>
          <p className="font-body text-xs sm:text-sm text-[var(--crm-muted)] max-w-md mt-3 leading-relaxed">
            Every custom architecture above can be tailored to your hotel, clinic, real estate group, or consumer brand.
          </p>
        </div>

        <Link
          to="/contact"
          className="group relative flex items-center justify-center w-40 h-40 sm:w-48 sm:h-48 rounded-full overflow-hidden border border-[var(--crm-border-strong)] bg-[var(--crm-surface)] transition-transform duration-500 hover:scale-105 shrink-0"
        >
          <div className="absolute w-[210%] h-[210%] top-[150%] left-1/2 -translate-x-1/2 rounded-[40%] bg-[#00D6A0] transition-all duration-[1.3s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:top-[-15%] group-hover:animate-[spin_8s_linear_infinite]" />
          <div className="relative z-10 flex flex-col items-center gap-1.5 text-center transition-colors duration-300 text-[var(--crm-text)] group-hover:text-[#080808]">
            <span className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.18em]">
              Start Build
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] opacity-65">
              Custom Quote
            </span>
            <ArrowUpRight className="w-4 h-4 mt-1 transition-transform duration-500 group-hover:rotate-45 group-hover:scale-125" />
          </div>
        </Link>
      </div>

      {/* ── INTERACTIVE WEBSITE STAGE MODAL ── */}
      <AnimatePresence>
        {activeDemo && (
          <DemoPreviewModal
            demo={activeDemo}
            currentIndex={activeDemoIndex >= 0 ? activeDemoIndex + 1 : 1}
            totalCount={activeModalList.length}
            onNavigate={activeModalList.length > 1 ? navigateModalDemo : undefined}
            onClose={() => setActiveDemo(null)}
          />
        )}
      </AnimatePresence>

      {/* ── CREATE CUSTOM WEBSITE DEMO MODAL ── */}
      <AnimatePresence>
        {isCreateOpen && (
          <CreateDemoCardModal
            nextNum={String(allDemos.length + 1).padStart(2, '0')}
            onClose={() => setIsCreateOpen(false)}
            onCreate={handleCreateCustomDemo}
          />
        )}
      </AnimatePresence>

      {/* ── FLOATING DEMO SYNC TOAST ── */}
      <AnimatePresence>
        {demoToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={`fixed bottom-5 right-5 z-[1000] max-w-sm px-4 py-2.5 rounded-xl border shadow-xl font-body text-xs font-medium backdrop-blur-md ${
              demoToast.type === 'error'
                ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
                : demoToast.type === 'info'
                ? 'bg-[#111111]/95 border-[#262626] text-[#F5F5F5]'
                : 'bg-[#07261f]/95 border-[#00D6A0]/40 text-[#b7ffea]'
            }`}
          >
            {demoToast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   MODAL: INTERACTIVE WEBSITE STAGE WITH DEVICE BEZELS & PAGING
───────────────────────────────────────────────────────────── */

function DemoPreviewModal({
  demo,
  currentIndex,
  totalCount,
  onNavigate,
  onClose
}: {
  demo: DemoItem;
  currentIndex: number;
  totalCount: number;
  onNavigate?: (dir: -1 | 1) => void;
  onClose: () => void;
}) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [iframeState, setIframeState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [showOverviewFallback, setShowOverviewFallback] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setIframeState('loading');
    setShowOverviewFallback(false);
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (
        onNavigate &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        if (e.key === 'ArrowLeft') onNavigate(-1);
        if (e.key === 'ArrowRight') onNavigate(1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [demo.id, onClose, onNavigate]);

  const deviceFrameClass =
    viewport === 'mobile'
      ? 'max-w-[395px] rounded-[38px] p-2.5 border-[6px] border-[#1e1e24] bg-[#0c0c0f] shadow-[0_30px_80px_rgba(0,0,0,0.85)]'
      : viewport === 'tablet'
      ? 'max-w-[780px] rounded-[28px] p-3 border-[6px] border-[#1e1e24] bg-[#0c0c0f] shadow-[0_30px_80px_rgba(0,0,0,0.85)]'
      : 'w-full rounded-2xl border border-[#262626] bg-[#111111] shadow-2xl';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[999] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 16 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[90vh] rounded-3xl bg-[#111111] text-[#F5F5F5] border border-[#262626] shadow-2xl flex flex-col overflow-hidden"
        style={{ borderTop: `3px solid ${demo.accent}` }}
      >
        {/* Studio Browser Chrome Toolbar */}
        <div className="px-4 py-3 border-b border-[#262626] bg-[#161616] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border shrink-0"
              style={{
                color: demo.accent,
                borderColor: `${demo.accent}40`,
                backgroundColor: `${demo.accent}15`
              }}
            >
              {demo.num}
            </span>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#080808] border border-[#262626] text-[11px] font-mono text-[#929292] min-w-0 max-w-[240px] sm:max-w-sm">
              <Globe className="w-3 h-3 shrink-0" style={{ color: demo.accent }} />
              <span className="truncate">{demo.displayUrl}</span>
            </div>
          </div>

          {/* Viewport Switcher */}
          <div className="flex items-center gap-1 rounded-full bg-[#080808] border border-[#262626] p-1">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`px-2.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1.5 font-mono text-[10px] ${
                viewport === 'desktop' ? 'bg-white/15 text-white' : 'text-[#929292] hover:text-white'
              }`}
              title="Desktop Viewport"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`px-2.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1.5 font-mono text-[10px] ${
                viewport === 'tablet' ? 'bg-white/15 text-white' : 'text-[#929292] hover:text-white'
              }`}
              title="Tablet Viewport"
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`px-2.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1.5 font-mono text-[10px] ${
                viewport === 'mobile' ? 'bg-white/15 text-white' : 'text-[#929292] hover:text-white'
              }`}
              title="Mobile Viewport"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mobile</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {onNavigate && (
              <div className="flex items-center gap-1 rounded-full bg-[#080808] border border-[#262626] p-1">
                <button
                  type="button"
                  onClick={() => onNavigate(-1)}
                  className="p-1 rounded-full text-[#929292] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Previous Site (←)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[10px] text-[#929292] px-1.5">
                  {String(currentIndex).padStart(2, '0')}/{String(totalCount).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(1)}
                  className="p-1 rounded-full text-[#929292] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Next Site (→)"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {demo.mode === 'live-url' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowOverviewFallback((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-[#080808] hover:bg-[#222] border border-[#262626] text-[11px] font-mono text-[#929292] hover:text-white cursor-pointer"
                  title="Switch between live embed and site overview card"
                >
                  {showOverviewFallback ? 'Live Embed' : 'Site Card'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOverviewFallback(false);
                    setIframeState('loading');
                    setReloadNonce((n) => n + 1);
                  }}
                  className="p-2 rounded-full bg-[#080808] hover:bg-[#222] border border-[#262626] text-[#929292] hover:text-white cursor-pointer"
                  title="Reload Website"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            {demo.url && (
              <a
                href={demo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-full text-[11px] font-mono font-bold text-[#080808] flex items-center gap-1.5 hover:brightness-110 transition-all"
                style={{ backgroundColor: demo.accent }}
              >
                <span>Open Live</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-[#080808] hover:bg-red-500/20 border border-[#262626] text-[#929292] hover:text-red-300 cursor-pointer"
              title="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Helpful Embed Banner for external live URLs */}
        {demo.mode === 'live-url' && demo.url && !showOverviewFallback && (
          <div className="px-4 py-1.5 bg-[#0e0e11] border-b border-[#262626] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#929292]">
            <span>
              If this live site blocks iframe embeds, click <strong className="text-[#F5F5F5]">Open Live ↗</strong> or toggle <strong className="text-[#F5F5F5]">Site Card</strong>.
            </span>
            <a
              href={demo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00D6A0] hover:underline"
            >
              Open {demo.displayUrl} →
            </a>
          </div>
        )}

        {/* Viewport Body with Sculpted Device Frame */}
        <div className="flex-1 overflow-auto bg-[#080808] p-3 sm:p-6 flex justify-center relative">
          <div
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full blur-[120px] opacity-10"
            style={{ backgroundColor: demo.accent }}
          />
          <div className={`${deviceFrameClass} w-full h-full transition-all duration-300 flex flex-col relative z-10`}>
            {viewport === 'mobile' && (
              <div className="flex justify-center pb-2 shrink-0">
                <div className="w-24 h-4 rounded-full bg-[#1a1a1f] border border-[#2a2a32] flex items-center justify-end px-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2a2a38]" />
                </div>
              </div>
            )}
            {viewport === 'tablet' && (
              <div className="flex justify-center pb-2 shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#2a2a32]" />
              </div>
            )}

            <div className={`flex-1 flex flex-col overflow-hidden ${viewport !== 'desktop' ? 'rounded-[24px] border border-[#262626] bg-[#111111]' : 'rounded-2xl'}`}>
              {demo.mode === 'live-url' && demo.url && !showOverviewFallback ? (
                <div className="relative flex-1 flex flex-col">
                  {iframeState === 'loading' && (
                    <div className="h-[2px] w-full bg-[#161616]">
                      <motion.div
                        initial={{ width: '10%' }}
                        animate={{ width: '85%' }}
                        transition={{ duration: 1.8 }}
                        className="h-full"
                        style={{ backgroundColor: demo.accent }}
                      />
                    </div>
                  )}
                  <iframe
                    key={`${demo.id}-${reloadNonce}`}
                    src={demo.url}
                    title={demo.title}
                    className="w-full flex-1 border-none bg-white"
                    onLoad={() => setIframeState('loaded')}
                    onError={() => {
                      setIframeState('error');
                      setShowOverviewFallback(true);
                    }}
                  />
                </div>
              ) : demo.mode === 'live-url' && demo.url ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <img
                    src={demo.image}
                    alt={demo.title}
                    className="w-full max-w-md h-52 object-cover rounded-2xl mb-6 border border-[#262626] shadow-2xl"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-widest mb-1" style={{ color: demo.accent }}>
                    {demo.industry} • {demo.highlight}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#F5F5F5] mb-2">{demo.title}</h3>
                  <p className="font-body text-xs md:text-sm text-[#929292] max-w-md mb-6 leading-relaxed">
                    {demo.desc}
                  </p>
                  <a
                    href={demo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded-full font-mono text-xs font-bold text-[#080808] inline-flex items-center gap-2 hover:brightness-110 transition-all"
                    style={{ backgroundColor: demo.accent }}
                  >
                    <span>Visit Live Website</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : demo.mode === 'interactive-hotel' ? (
                <InteractiveHotelPreview demo={demo} />
              ) : demo.mode === 'interactive-restaurant' ? (
                <InteractiveRestaurantPreview accent={demo.accent} />
              ) : demo.mode === 'interactive-ecommerce' ? (
                <InteractiveEcommercePreview accent={demo.accent} />
              ) : demo.mode === 'interactive-corporate' ? (
                <InteractiveCorporatePreview accent={demo.accent} />
              ) : (
                <InteractiveCreativePreview demo={demo} />
              )}
            </div>

            {viewport === 'mobile' && (
              <div className="flex justify-center pt-2 shrink-0">
                <div className="w-24 h-1 rounded-full bg-white/25" />
              </div>
            )}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3 border-t border-[#262626] bg-[#161616] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#929292]">
            <Sparkles className="w-3.5 h-3.5" style={{ color: demo.accent }} />
            <span>
              <strong className="text-[#F5F5F5]">{demo.title}</strong> • {demo.industry} • {demo.highlight}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/services/websites"
              className="px-3.5 py-1.5 rounded-full border border-[#262626] text-[#F5F5F5] hover:border-[#404040] font-mono text-[11px]"
            >
              Website Plans
            </Link>
            <Link
              to="/contact"
              className="px-4 py-1.5 rounded-full font-mono text-[11px] font-bold text-[#080808]"
              style={{ backgroundColor: demo.accent }}
            >
              Build This Site →
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── BUILT-IN INTERACTIVE WEBSITE PREVIEWS ─── */

function InteractiveHotelPreview({ demo }: { demo: DemoItem }) {
  const suites = [
    { name: 'Maharaja Royal Suite', rate: 28500, size: '1,450 sq ft', view: 'Lake & Courtyard View' },
    { name: 'Courtyard Pool Villa', rate: 18000, size: '920 sq ft', view: 'Private Plunge Pool' },
    { name: 'Heritage Deluxe Room', rate: 9500, size: '540 sq ft', view: 'Palace Garden Terrace' }
  ];
  const [selectedSuite, setSelectedSuite] = useState(0);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const [booked, setBooked] = useState(false);

  const suite = suites[selectedSuite];
  const total = suite.rate * nights;

  return (
    <div className="flex-1 p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto bg-[#0b0b0e] text-[#F5F5F5]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#262626]">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: demo.accent }}>
            Hotels &amp; Resorts • Website Booking Experience
          </span>
          <h4 className="font-display text-2xl font-bold mt-1">{demo.title}</h4>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#161616] border border-[#262626]">
            {guests} Guests
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#161616] border border-[#262626]">
            {nights} Nights
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {suites.map((s, idx) => {
          const active = idx === selectedSuite;
          return (
            <button
              key={s.name}
              type="button"
              onClick={() => {
                setSelectedSuite(idx);
                setBooked(false);
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#161616] border-[#F5B51B]'
                  : 'bg-[#111111] border-[#262626] hover:border-[#383838]'
              }`}
            >
              <div className="font-display font-bold text-sm">{s.name}</div>
              <div className="text-[11px] text-[#929292] mt-0.5">
                {s.size} • {s.view}
              </div>
              <div className="font-mono text-sm font-bold mt-3" style={{ color: demo.accent }}>
                ₹{s.rate.toLocaleString()} / night
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-[#262626] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-[#929292]">Nights:</span>
            <button
              type="button"
              onClick={() => setNights((n) => Math.max(1, n - 1))}
              className="w-7 h-7 rounded bg-[#161616] border border-[#262626] cursor-pointer"
            >
              -
            </button>
            <span>{nights}</span>
            <button
              type="button"
              onClick={() => setNights((n) => Math.min(14, n + 1))}
              className="w-7 h-7 rounded bg-[#161616] border border-[#262626] cursor-pointer"
            >
              +
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#929292]">Guests:</span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              className="w-7 h-7 rounded bg-[#161616] border border-[#262626] cursor-pointer"
            >
              -
            </button>
            <span>{guests}</span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(6, g + 1))}
              className="w-7 h-7 rounded bg-[#161616] border border-[#262626] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-mono text-[10px] text-[#929292] uppercase">Estimated Total</div>
            <div className="font-display text-xl font-bold">₹{total.toLocaleString()}</div>
          </div>
          <button
            type="button"
            onClick={() => setBooked(true)}
            className="px-4 py-2.5 rounded-xl font-mono text-xs font-bold text-[#080808] cursor-pointer hover:brightness-110"
            style={{ backgroundColor: demo.accent }}
          >
            Reserve Suite
          </button>
        </div>
      </div>

      {booked && (
        <div className="px-4 py-3 rounded-xl bg-[#00D6A0]/15 border border-[#00D6A0]/35 text-[#00D6A0] font-mono text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Demo Reservation Confirmed: {suite.name} ({nights} nights, {guests} guests) — Total ₹
            {total.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}

function InteractiveRestaurantPreview({ accent }: { accent: string }) {
  const [slot, setSlot] = useState('8:00 PM');
  const [guests, setGuests] = useState(4);
  const [reserved, setReserved] = useState(false);

  return (
    <div className="flex-1 p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto bg-[#0b0b0e] text-[#F5F5F5]">
      <div className="flex items-center justify-between border-b border-[#262626] pb-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: accent }}>
            Restaurants &amp; Cafes • Website Reservation Flow
          </span>
          <h4 className="font-display text-2xl font-bold mt-1">Saffron Table Bistro</h4>
        </div>
        <span className="px-3 py-1 rounded-lg bg-[#161616] border border-[#262626] font-mono text-xs">
          Tonight • {guests} Guests
        </span>
      </div>

      <div>
        <div className="font-mono text-[10px] uppercase text-[#929292] mb-2">
          Select Dinner Seating Time Slot
        </div>
        <div className="flex flex-wrap gap-2">
          {['7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setSlot(t);
                setReserved(false);
              }}
              className={`px-4 py-2 rounded-xl border font-mono text-xs font-bold cursor-pointer ${
                slot === t
                  ? 'text-[#080808] border-transparent'
                  : 'bg-[#111111] border-[#262626] text-[#929292] hover:text-white'
              }`}
              style={slot === t ? { backgroundColor: accent } : undefined}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-[#262626] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Calendar className="w-4 h-4 text-[#929292]" />
          <span>Table for</span>
          {[2, 4, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setGuests(n);
                setReserved(false);
              }}
              className={`px-2.5 py-1 rounded border cursor-pointer ${
                guests === n ? 'border-white text-white' : 'border-[#262626] text-[#929292]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setReserved(true)}
          className="px-4 py-2 rounded-xl font-mono text-xs font-bold text-[#080808] cursor-pointer"
          style={{ backgroundColor: accent }}
        >
          Book Table →
        </button>
      </div>

      {reserved && (
        <div className="px-4 py-3 rounded-xl bg-[#00D6A0]/15 border border-[#00D6A0]/35 text-[#00D6A0] font-mono text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Demo Table Held: {guests} Guests tonight at {slot}.</span>
        </div>
      )}
    </div>
  );
}

function InteractiveEcommercePreview({ accent }: { accent: string }) {
  const [size, setSize] = useState<'S' | 'M' | 'L' | 'XL'>('M');
  const [bagCount, setBagCount] = useState(1);

  return (
    <div className="flex-1 p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto bg-[#0b0b0e] text-[#F5F5F5]">
      <div className="flex items-center justify-between border-b border-[#262626] pb-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: accent }}>
            D2C E-Commerce Website • Instant Cart UX
          </span>
          <h4 className="font-display text-2xl font-bold mt-1">UrbanTheka Oversized Tee</h4>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-[#161616] border border-[#262626] font-mono text-xs font-semibold">
          Bag ({bagCount})
        </span>
      </div>

      <div className="p-5 rounded-xl bg-[#111111] border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="font-display text-2xl font-bold">₹1,899</div>
          <p className="text-xs text-[#929292] mt-1">280 GSM Heavyweight Cotton • Express Checkout Ready</p>
          <div className="flex items-center gap-2 mt-3">
            {(['S', 'M', 'L', 'XL'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSize(sz)}
                className={`w-9 h-9 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                  size === sz
                    ? 'text-[#080808] border-transparent'
                    : 'bg-[#161616] border-[#262626] text-[#929292]'
                }`}
                style={size === sz ? { backgroundColor: accent } : undefined}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setBagCount((c) => c + 1)}
          className="px-5 py-3 rounded-xl font-mono text-xs font-bold text-[#080808] cursor-pointer hover:brightness-110 shrink-0"
          style={{ backgroundColor: accent }}
        >
          Add Size {size} to Bag +
        </button>
      </div>
    </div>
  );
}

function InteractiveCorporatePreview({ accent }: { accent: string }) {
  const [tier, setTier] = useState<'Growth' | 'Institutional' | 'Global'>('Institutional');
  const data = {
    Growth: { aum: '₹12 Cr Minimum', yield: '14.2% Target IRR', advisor: 'Quarterly Reviews' },
    Institutional: { aum: '₹50 Cr Minimum', yield: '18.6% Target IRR', advisor: 'Dedicated Desk' },
    Global: { aum: '$10M Minimum', yield: '21.4% Multi-Asset', advisor: '24/7 Partner Coverage' }
  }[tier];

  return (
    <div className="flex-1 p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto bg-[#0b0b0e] text-[#F5F5F5]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#262626]">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: accent }}>
            Corporate &amp; Finance Website • Advisory Architecture
          </span>
          <h4 className="font-display text-2xl font-bold mt-1">Apex Capital Advisors</h4>
        </div>

        <div className="flex gap-1.5">
          {(['Growth', 'Institutional', 'Global'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTier(t)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer border ${
                tier === t
                  ? 'text-[#080808] border-transparent'
                  : 'bg-[#111111] border-[#262626] text-[#929292] hover:text-white'
              }`}
              style={tier === t ? { backgroundColor: accent } : undefined}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Mandate Scope</div>
          <div className="font-display text-lg font-bold mt-1">{data.aum}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Historical Benchmark</div>
          <div className="font-display text-lg font-bold mt-1 flex items-center gap-1.5" style={{ color: accent }}>
            <TrendingUp className="w-4 h-4" />
            <span>{data.yield}</span>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Advisory SLA</div>
          <div className="font-display text-lg font-bold mt-1">{data.advisor}</div>
        </div>
      </div>
    </div>
  );
}

function InteractiveCreativePreview({ demo }: { demo: DemoItem }) {
  const [section, setSection] = useState<'Architecture' | 'Interior' | 'Brand Film'>('Architecture');
  const metrics = {
    Architecture: { reach: '42 Projects Shipped', ctr: '4m 18s Avg Engagement', roi: '6x Awwwards Honoree' },
    Interior: { reach: '18 Hospitality Suites', ctr: '3D Virtual Walkthroughs', roi: '+190% Client Inquiries' },
    'Brand Film': { reach: '60 FPS Smooth Motion', ctr: 'Custom Shader Reel', roi: 'Zero Template Code' }
  }[section];

  return (
    <div className="flex-1 p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto bg-[#0b0b0e] text-[#F5F5F5]">
      <div className="relative h-44 rounded-xl overflow-hidden border border-[#262626]">
        <img src={demo.image} alt={demo.title} className="w-full h-full object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-4">
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: demo.accent }}>
            {section} Showcase
          </span>
          <h4 className="font-display text-2xl font-bold uppercase">{demo.title}</h4>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['Architecture', 'Interior', 'Brand Film'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setSection(c)}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold cursor-pointer border ${
              section === c
                ? 'text-[#080808] border-transparent'
                : 'bg-[#111111] border-[#262626] text-[#929292] hover:text-white'
            }`}
            style={section === c ? { backgroundColor: demo.accent } : undefined}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Highlight</div>
          <div className="font-display text-lg font-bold mt-1">{metrics.reach}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Experience</div>
          <div className="font-display text-lg font-bold mt-1">{metrics.ctr}</div>
        </div>
        <div className="p-4 rounded-xl bg-[#111111] border border-[#262626]">
          <div className="text-[10px] font-mono uppercase text-[#929292]">Outcome</div>
          <div className="font-display text-lg font-bold mt-1">{metrics.roi}</div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   MODAL: ADD WEBSITE DEMO CARD
───────────────────────────────────────────────────────────── */

function CreateDemoCardModal({
  nextNum,
  onClose,
  onCreate
}: {
  nextNum: string;
  onClose: () => void;
  onCreate: (demo: DemoItem) => void;
}) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [industry, setIndustry] = useState<WebsiteIndustry>('Hotels & Resorts');
  const [url, setUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [accent, setAccent] = useState('#00D6A0');
  const [highlight, setHighlight] = useState('Live Website Demo');
  const [desc, setDesc] = useState('');

  const ACCENT_PRESETS = ['#00D6A0', '#F5B51B', '#38BDF8', '#A855F7', '#F43F5E'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cleanUrl = url.trim();
    const formattedUrl = cleanUrl
      ? cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')
        ? cleanUrl
        : `https://${cleanUrl}`
      : undefined;

    const fallbackMode =
      industry === 'Hotels & Resorts'
        ? 'interactive-hotel'
        : industry === 'Restaurants & Cafes'
        ? 'interactive-restaurant'
        : industry === 'E-Commerce'
        ? 'interactive-ecommerce'
        : industry === 'Corporate & Finance'
        ? 'interactive-corporate'
        : 'interactive-creative';

    const industryDefaultImage =
      demosData.find((d) => d.industry === industry)?.image || projCreative;
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onCreate({
      id: `custom-demo-${Date.now()}`,
      num: nextNum,
      title: title.trim(),
      subtitle: subtitle.trim() || `${industry} Website`,
      industry,
      mode: formattedUrl ? 'live-url' : fallbackMode,
      url: formattedUrl,
      displayUrl: cleanUrl || `${title.trim().toLowerCase().replace(/\s+/g, '')}.executiveplans.in`,
      accent,
      image: imageUrl.trim() || industryDefaultImage,
      desc: desc.trim() || `Custom website demo card built for ${industry}.`,
      tags: parsedTags.length > 0 ? parsedTags : [industry, 'Website Demo'],
      highlight: highlight.trim() || 'Live Site'
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111111] border border-[#262626] text-[#F5F5F5] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-lg font-bold uppercase">Add Website Demo</h3>
            <p className="font-body text-xs text-[#929292] mt-0.5">
              Publish a new website demo card under any business type.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#929292] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs font-body">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
              Website Title *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lake Palace Resort"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
                Business / Industry Type
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as WebsiteIndustry)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none"
              >
                {WEBSITE_INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
                Highlight Metric
              </label>
              <input
                type="text"
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                placeholder="e.g. +220% Bookings"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
              Live Website URL (Optional)
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.vercel.app"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] font-mono outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
              Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Direct Room Booking Website"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
              Preview Image URL (Optional — auto-matches industry if blank)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] font-mono outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
                Tags (Comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="React, Booking Engine, Live"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
                Card Accent Color
              </label>
              <div className="flex items-center gap-2 py-1.5">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccent(hex)}
                    aria-label={`Select accent ${hex}`}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                      accent === hex ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#929292] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Brief overview of the website layout and conversion goals..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-[#F5F5F5] outline-none resize-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-[#161616] border border-[#262626] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#00D6A0] hover:brightness-110 text-[#080808] font-bold cursor-pointer"
            >
              Publish Website Demo
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
