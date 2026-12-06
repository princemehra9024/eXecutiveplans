import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Phone,
  MessageCircle,
  Mail,
  Copy,
  Check,
  Flame,
  Clock,
  CheckCircle2,
  Calendar,
  Building,
  Sparkles,
  IndianRupee,
  Briefcase,
  History,
  FileSpreadsheet,
  User,
  Plus,
  Trash2,
  Globe,
  Smartphone,
  Share2,
  UploadCloud,
  Eye
} from 'lucide-react';
import { Lead, LeadStatus, LeadPriority, LeadActivity, AlternateContact } from '../types/lead';
import { isUploadedToday, compressPackageImage } from '../utils/leadCsv';
import { servicesData } from '../data/servicesData';

interface LeadInspectorModalProps {
  lead: Lead | null;
  onClose: () => void;
  onSave: (data: Partial<Lead>) => void;
  onOpenWhatsApp?: (lead: Lead) => void;
}

type ScopeKey = 'Web' | 'App' | 'Social Media';

const SCOPE_OPTIONS: {
  key: ScopeKey;
  label: string;
  serviceDataKey: 'websites' | 'applications' | 'marketing';
  icon: React.ReactNode;
}[] = [
  { key: 'Web', label: 'Web', serviceDataKey: 'websites', icon: <Globe className="w-3.5 h-3.5" /> },
  { key: 'App', label: 'App', serviceDataKey: 'applications', icon: <Smartphone className="w-3.5 h-3.5" /> },
  { key: 'Social Media', label: 'Social Media', serviceDataKey: 'marketing', icon: <Share2 className="w-3.5 h-3.5" /> }
];

const STAGE_OPTIONS: {
  value: LeadStatus;
  label: string;
  activeClass: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'pending',
    label: 'Pending',
    activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]',
    icon: <Clock className="w-3.5 h-3.5" />
  },
  {
    value: 'interested',
    label: 'Interested',
    activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]',
    icon: <Flame className="w-3.5 h-3.5" />
  },
  {
    value: 'recall',
    label: 'Re-Call',
    activeClass: 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.2)]',
    icon: <Calendar className="w-3.5 h-3.5" />
  },
  {
    value: 'converted',
    label: 'Converted',
    activeClass: 'bg-purple-500/20 border-purple-400 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />
  },
  {
    value: 'not_interested',
    label: 'Cold',
    activeClass: 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.2)]',
    icon: <X className="w-3.5 h-3.5" />
  }
];

export default function LeadInspectorModal({
  lead,
  onClose,
  onSave,
  onOpenWhatsApp
}: LeadInspectorModalProps) {
  const [name, setName] = useState(lead?.name || '');
  const [phone, setPhone] = useState(lead?.phone || '');
  const [alternateContacts, setAlternateContacts] = useState<AlternateContact[]>(
    lead?.alternateContacts || []
  );
  const [email, setEmail] = useState(lead?.email || '');
  const [company, setCompany] = useState(lead?.company || '');
  const [status, setStatus] = useState<LeadStatus>(lead?.status || 'pending');
  const [priority, setPriority] = useState<LeadPriority>(lead?.priority || 'medium');

  const [services, setServices] = useState<string[]>(() => {
    const raw = lead?.services || [];
    const mapped = new Set<string>();
    raw.forEach((s) => {
      if (s === 'Web' || s === 'Website' || s === 'E-Commerce' || s === 'UI/UX Design' || s === '3D Experience') {
        mapped.add('Web');
      } else if (s === 'App' || s === 'Mobile App') {
        mapped.add('App');
      } else if (s === 'Social Media' || s === 'Branding' || s === 'Marketing / SEO') {
        mapped.add('Social Media');
      }
    });
    return Array.from(mapped);
  });

  const [activePackageTab, setActivePackageTab] = useState<ScopeKey>(() => {
    if (lead?.services?.some((s) => s === 'App' || s === 'Mobile App')) return 'App';
    if (lead?.services?.some((s) => s === 'Social Media' || s === 'Branding' || s === 'Marketing / SEO'))
      return 'Social Media';
    return 'Web';
  });

  const [packageName, setPackageName] = useState<string>(lead?.packageName || '');
  const [budget, setBudget] = useState<string>(lead?.budget || '');
  const [packageImage, setPackageImage] = useState<string>(lead?.packageImage || '');
  const [showFeatures, setShowFeatures] = useState(false);
  const [previewLightbox, setPreviewLightbox] = useState(false);

  const [recallDate, setRecallDate] = useState(lead?.recallDate || '');
  const [recallNote, setRecallNote] = useState(lead?.recallNote || '');
  const [notes, setNotes] = useState(lead?.notes || '');
  const [activityLog, setActivityLog] = useState<LeadActivity[]>(lead?.activityLog || []);
  const [copied, setCopied] = useState(false);

  const pkgImageInputRef = useRef<HTMLInputElement>(null);

  const initials = (name || 'NL')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAddAlternateContact = () => {
    setAlternateContacts((prev) => [
      ...prev,
      { id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, name: '', phone: '' }
    ]);
  };

  const handleUpdateAlternateContact = (id: string, field: 'name' | 'phone', val: string) => {
    setAlternateContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: val } : c))
    );
  };

  const handleRemoveAlternateContact = (id: string) => {
    setAlternateContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleService = (scope: ScopeKey) => {
    setServices((prev) => {
      const exists = prev.includes(scope);
      const next = exists ? prev.filter((item) => item !== scope) : [...prev, scope];
      if (!exists) setActivePackageTab(scope);
      return next;
    });
  };

  const handleSelectPackage = (pkgTitle: string, priceInr: string) => {
    const fullLabel = `${activePackageTab} ${pkgTitle}`;
    if (packageName === fullLabel && budget === priceInr) {
      setPackageName('');
      setBudget('');
      return;
    }
    setPackageName(fullLabel);
    setBudget(priceInr);
    if (!services.includes(activePackageTab)) {
      setServices((prev) => [...prev, activePackageTab]);
    }
  };

  const handlePackageImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    try {
      const dataUrl = await compressPackageImage(file);
      setPackageImage(dataUrl);
    } catch (err) {
      console.error('Image compression failed', err);
    }
    if (pkgImageInputRef.current) pkgImageInputRef.current.value = '';
  };

  const setRecallPreset = (preset: '1h' | 'today5' | 'tomorrow11' | 'clear') => {
    if (preset === 'clear') {
      setRecallDate('');
      return;
    }
    const d = new Date();
    if (preset === '1h') {
      d.setTime(d.getTime() + 60 * 60 * 1000);
    } else if (preset === 'today5') {
      d.setHours(17, 0, 0, 0);
      if (d.getTime() < Date.now()) d.setTime(Date.now() + 60 * 60 * 1000);
    } else if (preset === 'tomorrow11') {
      d.setDate(d.getDate() + 1);
      d.setHours(11, 0, 0, 0);
    }
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setRecallDate(localIso);
    setStatus('recall');
  };

  const logOutcome = (action: string, autoStatus?: LeadStatus, autoRecallHours?: number) => {
    const entry: LeadActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      action,
      timestamp: new Date().toISOString()
    };
    setActivityLog((prev) => [entry, ...prev]);
    if (autoStatus) setStatus(autoStatus);
    if (autoRecallHours) {
      const d = new Date(Date.now() + autoRecallHours * 3600 * 1000);
      const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      setRecallDate(localIso);
    }
  };

  const handleCopyPhone = () => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanedAlts = alternateContacts
      .map((c) => ({ ...c, name: c.name.trim(), phone: c.phone.trim() }))
      .filter((c) => c.name || c.phone);

    onSave({
      name: name.trim(),
      phone: phone.trim(),
      alternateContacts: cleanedAlts.length > 0 ? cleanedAlts : undefined,
      email: email.trim() || undefined,
      company: company.trim() || undefined,
      status,
      priority,
      services,
      packageName: packageName.trim() || undefined,
      budget: budget.trim() || undefined,
      packageImage: packageImage || undefined,
      recallDate: recallDate || undefined,
      recallNote: recallNote.trim() || undefined,
      notes: notes.trim() || undefined,
      activityLog
    });
  };

  const activeScopeConfig = SCOPE_OPTIONS.find((s) => s.key === activePackageTab) || SCOPE_OPTIONS[0];
  const activePlans = servicesData[activeScopeConfig.serviceDataKey]?.plans || [];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl rounded-2xl bg-[#111111] border border-[#262626] text-[#F5F5F5] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* ── MODAL HEADER PROFILE BAR ── */}
        <div className="p-5 md:p-6 border-b border-[#262626] bg-[#161616] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#00D6A0]/15 border border-[#00D6A0]/35 flex items-center justify-center font-display font-bold text-sm text-[#00D6A0] flex-none">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-lg md:text-xl font-bold uppercase tracking-tight truncate">
                  {lead ? name || lead.name : 'New Executive Lead'}
                </h3>
                {lead && isUploadedToday(lead) && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[9px] font-bold uppercase">
                    Today
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-white/60 mt-0.5 truncate">
                {lead?.batchName || lead?.source ? (
                  <span className="flex items-center gap-1 truncate">
                    <FileSpreadsheet className="w-3 h-3 text-emerald-400 flex-none" />
                    {lead.batchName || lead.source}
                  </span>
                ) : (
                  <span>Manual CRM Entry</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {phone && (
              <>
                <a
                  href={`tel:${phone}`}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-[11px] font-bold uppercase flex items-center gap-1.5 transition-transform hover:scale-105"
                  title="Call Primary Number"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                {lead && onOpenWhatsApp && (
                  <button
                    type="button"
                    onClick={() => onOpenWhatsApp(lead)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 font-mono text-[11px] font-bold uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                  title="Copy Primary Number"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-white/60 hover:text-rose-300 transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── STRUCTURED SCROLLABLE FORM BODY ── */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 md:p-6 flex flex-col gap-4 font-body">
          {/* SECTION 1: CONTACT IDENTITY + EXTRA NUMBERS */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-white/50">
                <User className="w-3.5 h-3.5 text-brand" />
                <span>01. Contact Identity</span>
              </div>

              <button
                type="button"
                onClick={handleAddAlternateContact}
                className="px-2.5 py-1 rounded-lg bg-brand/15 hover:bg-brand/25 border border-brand/40 text-brand text-[10px] font-mono font-bold uppercase flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add New Number</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                  Contact Name *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Urban Theka"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-sm text-white outline-none focus:border-brand transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                  Primary Phone *
                </label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98290 12345"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-sm font-mono text-white outline-none focus:border-brand transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                  Company / Brand
                </label>
                <div className="relative">
                  <Building className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Singhania Group"
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-sm text-white outline-none focus:border-brand transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-sm text-white outline-none focus:border-brand transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Extra Numbers with Contact Name */}
            <AnimatePresence>
              {alternateContacts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2"
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Additional Contact Numbers ({alternateContacts.length})
                  </span>
                  {alternateContacts.map((alt) => {
                    const cleanAlt = alt.phone.replace(/[^0-9]/g, '');
                    return (
                      <div
                        key={alt.id}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl bg-black/30 border border-white/10"
                      >
                        <input
                          type="text"
                          value={alt.name}
                          onChange={(e) => handleUpdateAlternateContact(alt.id, 'name', e.target.value)}
                          placeholder="Person Name (e.g. Partner / Manager)"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white placeholder-white/35 outline-none focus:border-brand"
                        />
                        <input
                          type="text"
                          value={alt.phone}
                          onChange={(e) => handleUpdateAlternateContact(alt.id, 'phone', e.target.value)}
                          placeholder="Phone Number"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-white/35 outline-none focus:border-brand"
                        />
                        <div className="flex items-center gap-1 justify-end shrink-0">
                          {alt.phone && (
                            <a
                              href={`tel:${alt.phone}`}
                              className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-black transition-colors"
                              title={`Call ${alt.name || alt.phone}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {cleanAlt && (
                            <a
                              href={`https://wa.me/${cleanAlt}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600 text-emerald-400 hover:text-white transition-colors"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveAlternateContact(alt.id)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 transition-colors cursor-pointer"
                            title="Remove Number"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* SECTION 2: PIPELINE STAGE & PRIORITY (+ CONDITIONAL RE-CALL SCHEDULE) */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-white/50">
                <Sparkles className="w-3.5 h-3.5 text-brand" />
                <span>02. Pipeline Stage & Priority</span>
              </div>

              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 text-[10px] font-mono">
                {(['high', 'medium', 'low'] as LeadPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`px-2.5 py-1 rounded-lg uppercase font-bold transition-all cursor-pointer ${
                      priority === p
                        ? p === 'high'
                          ? 'bg-rose-500 text-white'
                          : p === 'medium'
                          ? 'bg-amber-400 text-black'
                          : 'bg-white/20 text-white'
                        : 'text-white/50 hover:text-white'
                    }`}
                  >
                    {p === 'high' ? '🔥 High' : p === 'medium' ? 'Normal' : 'Low'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STAGE_OPTIONS.map((opt) => {
                const isSelected = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={`py-2 px-2.5 rounded-xl border font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? opt.activeClass
                        : 'bg-black/30 border-white/10 text-white/60 hover:text-white hover:border-white/25'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* RE-CALL SCHEDULE: Only shown AFTER clicking Re-Call */}
            <AnimatePresence>
              {status === 'recall' && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 14 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-blue-500/35 bg-blue-500/[0.06] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-blue-300">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Re-Call Schedule</span>
                      </div>

                      <div className="flex items-center gap-1 flex-wrap text-[10px] font-mono">
                        <button
                          type="button"
                          onClick={() => setRecallPreset('1h')}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-blue-500/25 border border-white/10 text-white/80 cursor-pointer"
                        >
                          +1h
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecallPreset('today5')}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-blue-500/25 border border-white/10 text-white/80 cursor-pointer"
                        >
                          Today 5 PM
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecallPreset('tomorrow11')}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-blue-500/25 border border-white/10 text-white/80 cursor-pointer"
                        >
                          Tomorrow 11 AM
                        </button>
                        {recallDate && (
                          <button
                            type="button"
                            onClick={() => setRecallPreset('clear')}
                            className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                          Callback Date & Time
                        </label>
                        <input
                          type="datetime-local"
                          value={recallDate}
                          onChange={(e) => setRecallDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white outline-none focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-white/60 mb-1">
                          Callback Objective
                        </label>
                        <input
                          type="text"
                          value={recallNote}
                          onChange={(e) => setRecallNote(e.target.value)}
                          placeholder="e.g. Discuss proposal & quote"
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder-white/30 outline-none focus:border-blue-400"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* SECTION 3: COMPACT 3 SERVICE TYPES + PACKAGE PRICING + PACKAGE IMAGE UPLOAD */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-white/50">
                <Briefcase className="w-3.5 h-3.5 text-brand" />
                <span>03. Project Scope & Packages</span>
              </div>

              {/* Compact 3 Service Type Toggles */}
              <div className="flex items-center gap-1.5">
                {SCOPE_OPTIONS.map((opt) => {
                  const active = services.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleService(opt.key)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-brand/20 border-brand text-brand shadow-sm'
                          : 'bg-black/40 border-white/10 text-white/65 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Package Category Selector Strip */}
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1 text-[10px] font-mono">
                <span className="text-white/45 mr-1 uppercase">Packages:</span>
                {SCOPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setActivePackageTab(opt.key)}
                    className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      activePackageTab === opt.key
                        ? 'bg-white/15 text-white font-bold'
                        : 'text-white/45 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowFeatures((prev) => !prev)}
                className="text-[10px] font-mono text-brand hover:underline cursor-pointer"
              >
                {showFeatures ? 'Hide Features' : 'View Features'}
              </button>
            </div>

            {/* 3 Official Package Price Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
              {activePlans.map((plan) => {
                const fullName = `${activePackageTab} ${plan.name}`;
                const isPicked = packageName === fullName || budget === plan.price.INR;
                return (
                  <button
                    key={plan.name}
                    type="button"
                    onClick={() => handleSelectPackage(plan.name, plan.price.INR)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isPicked
                        ? 'bg-emerald-500/15 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                        : 'bg-black/35 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-white/60 font-bold">
                          {plan.name.replace(' Package', '')}
                        </span>
                        {isPicked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-none" />}
                      </div>
                      <div className="font-mono text-xs sm:text-sm font-bold text-emerald-300">
                        {plan.price.INR}
                      </div>
                    </div>

                    {showFeatures && (
                      <ul className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-0.5 text-[10px] text-white/65">
                        {plan.features.slice(0, 4).map((f) => (
                          <li key={f} className="truncate">• {f}</li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Agreed Price + Custom Package Image Upload */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Selected / Custom Price (e.g. ₹25,000)"
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-emerald-300 placeholder-white/35 outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <input
                  ref={pkgImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handlePackageImageUpload(e.target.files[0]);
                  }}
                  className="hidden"
                />

                {packageImage ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={packageImage}
                        alt="Package Preview"
                        className="w-7 h-7 rounded-md object-cover border border-white/20 flex-none"
                      />
                      <span className="text-[11px] font-mono text-emerald-300 truncate">
                        Package Attached
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewLightbox(true)}
                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                        title="View Full Package Image"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPackageImage('')}
                        className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
                        title="Remove Image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => pkgImageInputRef.current?.click()}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 hover:bg-white/10 border border-dashed border-white/20 hover:border-brand/60 text-xs font-mono text-white/70 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-brand" />
                    <span>Upload Package Image</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* SECTION 4: CALL OUTCOME LOGGER & NOTES */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-white/50 mb-3">
              <History className="w-3.5 h-3.5 text-brand" />
              <span>04. Quick Call Log & Notes</span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => logOutcome('Spoke on Call — Interested', 'interested')}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono cursor-pointer transition-colors"
              >
                📞 Spoke — Interested
              </button>
              <button
                type="button"
                onClick={() => logOutcome('No Answer — Auto Re-Call +2h', 'recall', 2)}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-mono cursor-pointer transition-colors"
              >
                📵 No Answer (+2h Re-call)
              </button>
              <button
                type="button"
                onClick={() => logOutcome('Sent Package on WhatsApp')}
                className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-[11px] font-mono cursor-pointer transition-colors"
              >
                💬 Sent WhatsApp
              </button>
              <button
                type="button"
                onClick={() => logOutcome('Asked for Quotation / Proposal', 'interested')}
                className="px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-[11px] font-mono cursor-pointer transition-colors"
              >
                📄 Quote Requested
              </button>
              <button
                type="button"
                onClick={() => logOutcome('Not Interested / Budget Mismatch', 'not_interested')}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-mono cursor-pointer transition-colors"
              >
                ❄️ Not Interested
              </button>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write detailed requirements, decision-maker info, timeline, or discussion summary..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 outline-none focus:border-brand resize-none leading-relaxed"
            />

            {activityLog.length > 0 && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-2">
                  Activity Log ({activityLog.length})
                </span>
                <div className="flex flex-col gap-1.5 max-h-24 overflow-y-auto pr-1">
                  {activityLog.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-black/30 border border-white/5 text-[11px]"
                    >
                      <span className="text-white/85 font-medium truncate">{item.action}</span>
                      <span className="font-mono text-[10px] text-white/45 shrink-0">
                        {new Date(item.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer Submit Bar */}
          <div className="flex gap-3 pt-1 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-[#161616] hover:bg-[#1f1f1f] border border-[#262626] font-body text-xs font-semibold text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-[2] py-2.5 rounded-xl bg-[#00D6A0] hover:brightness-110 text-[#080808] font-body text-xs font-bold transition-all cursor-pointer"
            >
              {lead ? 'Save Executive Updates' : 'Create Executive Lead'}
            </button>
          </div>
        </form>
      </motion.div>

      {/* Package Image Fullscreen Lightbox */}
      <AnimatePresence>
        {previewLightbox && packageImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewLightbox(false)}
            className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <div className="relative max-w-4xl max-h-[90vh]">
              <button
                type="button"
                onClick={() => setPreviewLightbox(false)}
                className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={packageImage}
                alt="Attached Package"
                className="max-w-full max-h-[85vh] rounded-2xl border border-white/20 shadow-2xl object-contain"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
