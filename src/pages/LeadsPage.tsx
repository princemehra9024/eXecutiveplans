import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import {
  FileSpreadsheet,
  Download,
  Plus,
  Search,
  Calendar,
  Clock,
  Trash2,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LayoutGrid,
  List,
  Flame,
  UserCheck,
  HelpCircle,
  ArrowUpDown,
  X,
  CalendarCheck,
  ChevronDown,
  Layers,
  FolderOpen,
  Zap,
  Globe,
  Smartphone,
  Share2,
  Columns3,
  RotateCcw
} from 'lucide-react';
import SEO from '../components/SEO';
import LeadAuthModal from '../components/LeadAuthModal';
import RecallCommandRadar from '../components/RecallCommandRadar';
import WhatsAppFollowUpModal from '../components/WhatsAppFollowUpModal';
import TodayUploadDetector, { CsvUploadFeedback } from '../components/TodayUploadDetector';
import LeadInspectorModal from '../components/LeadInspectorModal';
import FocusCallQueueModal from '../components/FocusCallQueueModal';
import LeadBoardView from '../components/LeadBoardView';
import LeadTableView from '../components/LeadTableView';
import LeadContactCard from '../components/LeadContactCard';
import LeadDetailsDrawer from '../components/LeadDetailsDrawer';
import PipelineOverviewBar from '../components/PipelineOverviewBar';
import AnimatedCounter from '../components/AnimatedCounter';
import ConfirmActionModal from '../components/ConfirmActionModal';
import { Lead, LeadStatus, LeadStats, CsvImportResult } from '../types/lead';
import {
  loadSavedLeads,
  persistLeads,
  parseLeadsCsv,
  exportLeadsToCsv,
  downloadSampleCsv,
  getRecallTiming,
  getLocalDateKey,
  isUploadedToday,
  formatLocalDateLabel,
  summarizeCsvBatches,
  createActivityEntry,
  toLocalDateTimeValue,
  INITIAL_LEADS,
  STORAGE_KEY,
  AUTH_STORAGE_KEY
} from '../utils/leadCsv';
import {
  ApiError,
  bulkDeleteLeadsApi,
  bulkUpdateStatusApi,
  clearAllLeadsApi,
  createLeadApi,
  deleteBatchApi,
  deleteLeadApi,
  fetchLeadsApi,
  importLeadsApi,
  logoutCrmApi,
  restoreSampleLeadsApi,
  syncLocalLeadsApi,
  updateLeadApi,
  verifyCrmSessionApi
} from '../utils/crmApi';
import {
  isFirebaseAuthConfigured,
  isFirebaseClientConfigured,
  isRealtimeDbConfigured
} from '../lib/firebaseConfig';
import { signOutFirebaseEmail, subscribeAuthState } from '../utils/authService';
import { probeFirestoreConnection } from '../utils/firestoreService';
import {
  bulkDeleteLeadsRtdb,
  clearAllLeadsRtdb,
  deleteLeadRtdb,
  probeRtdbConnection,
  RtdbSyncState,
  subscribeLeadsRtdb,
  syncLeadsBatchRtdb,
  upsertLeadRtdb
} from '../utils/rtdbService';

const STATUS_LABELS: Record<LeadStatus, string> = {
  pending: 'Pending',
  interested: 'Interested',
  recall: 'Re-Call',
  converted: 'Converted',
  not_interested: 'Cold'
};

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'warning';
  action: () => void;
}

export default function LeadsPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem(AUTH_STORAGE_KEY) === 'authorized';
  });
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState<boolean>(() => !isFirebaseAuthConfigured());

  const canEnterCrm =
    isAuthenticated &&
    (!isFirebaseAuthConfigured() || (firebaseAuthReady && Boolean(firebaseUser?.emailVerified)));

  useEffect(() => {
    return subscribeAuthState(
      (user) => setFirebaseUser(user),
      () => setFirebaseAuthReady(true)
    );
  }, []);

  const [leads, setLeads] = useState<Lead[]>(() => loadSavedLeads());
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [firebaseStatus, setFirebaseStatus] = useState<'connected' | 'locked' | 'ready' | 'unconfigured'>(() =>
    isFirebaseClientConfigured() ? 'ready' : 'unconfigured'
  );

  // Filters & view state
  const [activeTab, setActiveTab] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'Web' | 'App' | 'Social Media'>('all');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [groupBy, setGroupBy] = useState<'status' | 'date' | 'none'>('status');
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'recall' | 'name' | 'status'>('newest');
  const [viewMode, setViewMode] = useState<'list' | 'board' | 'table'>('list');
  const [recallSubFilter, setRecallSubFilter] = useState<'all' | 'overdue' | 'today' | 'upcoming'>('all');

  // Modals, Drawer & Feedback state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [inspectingLeadId, setInspectingLeadId] = useState<string | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [recallModalLead, setRecallModalLead] = useState<Lead | null>(null);
  const [whatsAppModalLead, setWhatsAppModalLead] = useState<Lead | null>(null);
  const [isFocusQueueOpen, setIsFocusQueueOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const [isBatchMenuOpen, setIsBatchMenuOpen] = useState(false);
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [lastImport, setLastImport] = useState<CsvImportResult | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<CsvUploadFeedback>({ status: 'idle', progress: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Drag & Drop CSV refs
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const leadsRef = useRef<Lead[]>(leads);
  leadsRef.current = leads;
  const recentlyDeletedIdsRef = useRef<Set<string>>(new Set());

  const applyRtdbResult = (state: RtdbSyncState) => {
    if (state === 'connected') {
      setFirebaseStatus('connected');
    } else if (state === 'locked') {
      setFirebaseStatus('locked');
    }
  };

  const runRtdbSync = (task: () => Promise<RtdbSyncState>) => {
    if (!isRealtimeDbConfigured()) return;
    void task().then(applyRtdbResult);
  };

  const markDeletedLocally = (ids: string[]) => {
    ids.forEach((id) => recentlyDeletedIdsRef.current.add(id));
  };

  // Verify server session, load SQLite leads, & stream live RTDB updates
  useEffect(() => {
    if (!canEnterCrm) return;
    let cancelled = false;
    let unsubscribeRtdb = () => {};
    setIsHydrating(true);
    setBackendStatus('checking');

    (async () => {
      const sessionState = await verifyCrmSessionApi();
      if (cancelled) return;

      if (sessionState === 'invalid') {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        setIsAuthenticated(false);
        setBackendStatus('connected');
        setIsHydrating(false);
        return;
      }

      const startRtdbLiveSync = (baseLeads: Lead[], backendOnline: boolean) => {
        if (!isRealtimeDbConfigured()) {
          void probeFirestoreConnection().then((fbState) => {
            if (!cancelled) {
              setFirebaseStatus(
                fbState === 'connected' ? 'connected' : isFirebaseClientConfigured() ? 'ready' : 'unconfigured'
              );
            }
          });
          return;
        }

        if (backendOnline) {
          if (baseLeads.length > 0) {
            void syncLeadsBatchRtdb(baseLeads, false).then((state) => {
              if (!cancelled) applyRtdbResult(state);
            });
          } else {
            void probeRtdbConnection().then((state) => {
              if (!cancelled) applyRtdbResult(state);
            });
          }
        } else {
          void probeRtdbConnection().then((state) => {
            if (!cancelled) applyRtdbResult(state);
          });
        }

        unsubscribeRtdb = subscribeLeadsRtdb(
          (remoteLeads) => {
            if (cancelled) return;
            setFirebaseStatus('connected');

            if (!backendOnline) {
              const visibleRemote = remoteLeads.filter(
                (r) => !recentlyDeletedIdsRef.current.has(r.id)
              );
              if (visibleRemote.length > 0) {
                setLeads(visibleRemote);
              }
              return;
            }

            const localIds = new Set(leadsRef.current.map((l) => l.id));
            const newlyArrived = remoteLeads.filter(
              (r) => !localIds.has(r.id) && !recentlyDeletedIdsRef.current.has(r.id)
            );
            if (newlyArrived.length > 0) {
              setLeads((prev) => {
                const existing = new Set(prev.map((p) => p.id));
                const fresh = newlyArrived.filter((n) => !existing.has(n.id));
                return fresh.length > 0 ? [...fresh, ...prev] : prev;
              });
              void syncLocalLeadsApi(newlyArrived).catch(() => {});
              showToast(
                `Synced ${newlyArrived.length} new lead${newlyArrived.length > 1 ? 's' : ''} from Firebase RTDB`,
                'info'
              );
            }
          },
          (status) => {
            if (!cancelled) applyRtdbResult(status);
          }
        );
      };

      if (sessionState === 'offline') {
        setBackendStatus('offline');
        const hasCachedLocal = localStorage.getItem(STORAGE_KEY) !== null;
        startRtdbLiveSync(hasCachedLocal ? loadSavedLeads() : [], false);
        setIsHydrating(false);
        return;
      }

      setBackendStatus('connected');
      try {
        const migratedKey = 'ep_crm_sqlite_migrated_v1';
        const alreadyMigrated = localStorage.getItem(migratedKey) === '1';
        let hydratedLeads: Lead[];
        if (!alreadyMigrated) {
          const localLeads = loadSavedLeads();
          const synced = await syncLocalLeadsApi(localLeads);
          hydratedLeads = synced.leads;
          if (!cancelled) {
            localStorage.setItem(migratedKey, '1');
            setLeads(hydratedLeads);
          }
        } else {
          hydratedLeads = await fetchLeadsApi();
          if (!cancelled) setLeads(hydratedLeads);
        }

        if (!cancelled) {
          startRtdbLiveSync(hydratedLeads, true);
        }
      } catch (err) {
        if (!cancelled && err instanceof ApiError && err.status === 401) {
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
          setIsAuthenticated(false);
        } else if (!cancelled) {
          setBackendStatus('offline');
          startRtdbLiveSync(loadSavedLeads(), false);
        }
      } finally {
        if (!cancelled) setIsHydrating(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribeRtdb();
    };
  }, [canEnterCrm]);

  // Debounce search query (180ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 180);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Persist leads
  useEffect(() => {
    persistLeads(leads);
  }, [leads]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!canEnterCrm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (lightboxImage) setLightboxImage(null);
        else if (confirmState) setConfirmState(null);
        else if (whatsAppModalLead) setWhatsAppModalLead(null);
        else if (recallModalLead) setRecallModalLead(null);
        else if (editingLead || isAddModalOpen) {
          setEditingLead(null);
          setIsAddModalOpen(false);
        } else if (isFocusQueueOpen) setIsFocusQueueOpen(false);
        else if (isBatchMenuOpen || isSortMenuOpen) {
          setIsBatchMenuOpen(false);
          setIsSortMenuOpen(false);
        } else if (inspectingLeadId) setInspectingLeadId(null);
        else if (document.activeElement === searchInputRef.current && searchInput) {
          setSearchInput('');
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n' && !editingLead && !isAddModalOpen) {
        e.preventDefault();
        setIsAddModalOpen(true);
      } else if (e.key === '1') {
        setViewMode('list');
      } else if (e.key === '2') {
        setViewMode('board');
      } else if (e.key === '3') {
        setViewMode('table');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    canEnterCrm,
    lightboxImage,
    confirmState,
    isBatchMenuOpen,
    isSortMenuOpen,
    inspectingLeadId,
    searchInput,
    editingLead,
    isAddModalOpen,
    recallModalLead,
    whatsAppModalLead,
    isFocusQueueOpen
  ]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const syncToBackend = async <T,>(task: () => Promise<T>): Promise<T | null> => {
    if (backendStatus === 'offline') return null;
    try {
      const res = await task();
      if (backendStatus !== 'connected') setBackendStatus('connected');
      return res;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void logoutCrmApi();
        setIsAuthenticated(false);
        showToast('Session expired. Please unlock the portal again.', 'error');
      } else {
        setBackendStatus('offline');
      }
      return null;
    }
  };

  const handleLogout = () => {
    void logoutCrmApi();
    setIsAuthenticated(false);
  };

  const handleFullSignOut = async () => {
    await signOutFirebaseEmail();
    void logoutCrmApi();
    setIsAuthenticated(false);
  };

  // CSV drag & drop
  const handleDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processCsvFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processCsvFile(e.target.files[0]);
    }
  };

  const processCsvFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && !file.type.includes('csv') && !file.type.includes('text')) {
      setUploadFeedback({
        status: 'error',
        progress: 0,
        fileName: file.name,
        message: `"${file.name}" is not a valid CSV file.`
      });
      showToast('Please upload a valid .csv file.', 'error');
      return;
    }

    setUploadFeedback({ status: 'parsing', progress: 35, fileName: file.name });
    const reader = new FileReader();

    reader.onload = (event) => {
      setUploadFeedback({ status: 'parsing', progress: 75, fileName: file.name });
      setTimeout(() => {
        try {
          const text = event.target?.result as string;
          const result = parseLeadsCsv(text, file.name, leads);

          if (result.totalParsed === 0) {
            setUploadFeedback({
              status: 'error',
              progress: 0,
              fileName: file.name,
              message: `No readable contact rows found in "${file.name}".`
            });
            showToast('No readable leads found in CSV. Check column headers.', 'error');
            return;
          }

          if (result.newLeads.length === 0 && result.duplicateCount > 0) {
            setUploadFeedback({
              status: 'success',
              progress: 100,
              fileName: file.name
            });
            setLastImport(result);
            showToast(
              `"${file.name}": All ${result.duplicateCount} contacts already exist in pipeline.`,
              'info'
            );
            return;
          }

          setLeads((prev) => [...result.newLeads, ...prev]);
          setLastImport(result);
          setActiveTab('today');
          setSelectedBatchId('all');
          setUploadFeedback({ status: 'success', progress: 100, fileName: file.name });

          void syncToBackend(() => importLeadsApi(result.newLeads));
          runRtdbSync(() => syncLeadsBatchRtdb(result.newLeads, false));

          showToast(
            `Imported ${result.newLeads.length} leads from "${file.name}"${
              result.duplicateCount > 0 ? ` (${result.duplicateCount} duplicates skipped)` : ''
            }`
          );
        } catch (err) {
          console.error(err);
          setUploadFeedback({
            status: 'error',
            progress: 0,
            fileName: file.name,
            message: 'Failed to parse CSV file structure.'
          });
          showToast('Failed to process CSV file.', 'error');
        }
      }, 220);
    };

    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Lead mutations with timeline logging & backend persistence
  const updateLeadStatus = (id: string, newStatus: LeadStatus) => {
    const nowIso = new Date().toISOString();
    const target = leads.find((l) => l.id === id);
    if (!target || target.status === newStatus) return;
    const entry = createActivityEntry(`Status changed to ${STATUS_LABELS[newStatus]}`, nowIso);
    const nextLog = [entry, ...(target.activityLog || [])];
    const updatedLead: Lead = { ...target, status: newStatus, activityLog: nextLog, updatedAt: nowIso };
    setLeads((prev) => prev.map((l) => (l.id === id ? updatedLead : l)));
    void syncToBackend(() =>
      updateLeadApi(id, { status: newStatus, activityLog: nextLog, updatedAt: nowIso })
    );
    runRtdbSync(() => upsertLeadRtdb(updatedLead));
    showToast(`Status updated to ${STATUS_LABELS[newStatus]}`);
  };

  const handleTogglePriority = (lead: Lead) => {
    const nextPriority = lead.priority === 'high' ? 'medium' : 'high';
    const nowIso = new Date().toISOString();
    const entry = createActivityEntry(
      nextPriority === 'high' ? 'Marked High Priority' : 'Cleared High Priority',
      nowIso
    );
    const nextLog = [entry, ...(lead.activityLog || [])];
    const updatedLead: Lead = { ...lead, priority: nextPriority, activityLog: nextLog, updatedAt: nowIso };
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? updatedLead : l)));
    void syncToBackend(() =>
      updateLeadApi(lead.id, { priority: nextPriority, activityLog: nextLog, updatedAt: nowIso })
    );
    runRtdbSync(() => upsertLeadRtdb(updatedLead));
    showToast(nextPriority === 'high' ? 'Marked High Priority' : 'Priority set to Normal');
  };

  const requestDeleteLead = (lead: Lead) => {
    setConfirmState({
      title: `Delete "${lead.name}"?`,
      description:
        'This contact and all recorded callback notes and timeline history will be permanently removed from your pipeline.',
      confirmLabel: 'Delete Contact',
      tone: 'danger',
      action: () => {
        setLeads((prev) => prev.filter((l) => l.id !== lead.id));
        setSelectedIds((prev) => prev.filter((id) => id !== lead.id));
        if (inspectingLeadId === lead.id) setInspectingLeadId(null);
        setConfirmState(null);
        markDeletedLocally([lead.id]);
        void syncToBackend(() => deleteLeadApi(lead.id));
        runRtdbSync(() => deleteLeadRtdb(lead.id));
        showToast(`Deleted "${lead.name}".`);
      }
    });
  };

  const saveLead = (leadData: Partial<Lead>) => {
    const nowIso = new Date().toISOString();
    if (editingLead) {
      const entry = createActivityEntry('Lead profile updated', nowIso);
      const nextLog = [entry, ...(leadData.activityLog || editingLead.activityLog || [])];
      const patch: Partial<Lead> = { ...leadData, activityLog: nextLog, updatedAt: nowIso };
      const editId = editingLead.id;
      const updatedLead = { ...editingLead, ...patch } as Lead;
      setLeads((prev) =>
        prev.map((l) => (l.id === editId ? updatedLead : l))
      );
      setEditingLead(null);
      void syncToBackend(() => updateLeadApi(editId, patch));
      runRtdbSync(() => upsertLeadRtdb(updatedLead));
      showToast('Lead details updated.');
    } else {
      const newLead: Lead = {
        id: `lead-man-${Date.now()}`,
        name: leadData.name || 'New Lead',
        phone: leadData.phone || '',
        alternateContacts: leadData.alternateContacts,
        email: leadData.email,
        company: leadData.company,
        status: leadData.status || 'pending',
        priority: leadData.priority || 'medium',
        services: leadData.services,
        packageName: leadData.packageName,
        budget: leadData.budget,
        packageImage: leadData.packageImage,
        notes: leadData.notes,
        recallDate: leadData.recallDate,
        recallNote: leadData.recallNote,
        activityLog: [
          createActivityEntry('Lead created manually', nowIso),
          ...(leadData.activityLog || [])
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
        uploadedAt: nowIso,
        source: 'Manual Entry'
      };
      setLeads((prev) => [newLead, ...prev]);
      setIsAddModalOpen(false);
      void syncToBackend(() => createLeadApi(newLead));
      runRtdbSync(() => upsertLeadRtdb(newLead));
      showToast('New lead added to pipeline.');
    }
  };

  const saveRecall = (id: string, recallDate: string, recallNote: string) => {
    const nowIso = new Date().toISOString();
    const formatted = recallDate ? new Date(recallDate).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    const entry = createActivityEntry(
      formatted ? `Callback scheduled for ${formatted}` : 'Callback scheduled',
      nowIso
    );
    const target = leads.find((l) => l.id === id);
    const nextLog = [entry, ...(target?.activityLog || [])];
    const patch: Partial<Lead> = {
      status: 'recall',
      recallDate,
      recallNote,
      activityLog: nextLog,
      updatedAt: nowIso
    };
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setRecallModalLead(null);
    void syncToBackend(() => updateLeadApi(id, patch));
    if (target) runRtdbSync(() => upsertLeadRtdb({ ...target, ...patch } as Lead));
    showToast('Callback date & time scheduled.');
  };

  const handleQuickReschedule = (id: string, hoursToAdd: number) => {
    const nowIso = new Date().toISOString();
    const d = new Date(Date.now() + hoursToAdd * 3600 * 1000);
    const dateStr = toLocalDateTimeValue(d);
    const entry = createActivityEntry(`Callback rescheduled (+${hoursToAdd}h)`, nowIso);
    const target = leads.find((l) => l.id === id);
    const nextLog = [entry, ...(target?.activityLog || [])];
    const patch: Partial<Lead> = { status: 'recall', recallDate: dateStr, activityLog: nextLog, updatedAt: nowIso };
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    void syncToBackend(() => updateLeadApi(id, patch));
    if (target) runRtdbSync(() => upsertLeadRtdb({ ...target, ...patch } as Lead));
    showToast(`Rescheduled callback by +${hoursToAdd}h.`);
  };

  const handleCompleteRecall = (id: string, newStatus: LeadStatus) => {
    const nowIso = new Date().toISOString();
    const entry = createActivityEntry(`Call completed — moved to ${STATUS_LABELS[newStatus]}`, nowIso);
    const target = leads.find((l) => l.id === id);
    const nextLog = [entry, ...(target?.activityLog || [])];
    const patch: Partial<Lead> = { status: newStatus, activityLog: nextLog, updatedAt: nowIso };
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    void syncToBackend(() => updateLeadApi(id, patch));
    if (target) runRtdbSync(() => upsertLeadRtdb({ ...target, ...patch } as Lead));
    showToast(`Moved to ${STATUS_LABELS[newStatus]}.`);
  };

  const handleLeadQuickUpdate = (id: string, updates: Partial<Lead>, actionLogText?: string) => {
    const nowIso = new Date().toISOString();
    const target = leads.find((l) => l.id === id);
    const nextLog = actionLogText
      ? [createActivityEntry(actionLogText, nowIso), ...(target?.activityLog || [])]
      : target?.activityLog;
    const patch: Partial<Lead> = { ...updates, activityLog: nextLog, updatedAt: nowIso };
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    void syncToBackend(() => updateLeadApi(id, patch));
    if (target) runRtdbSync(() => upsertLeadRtdb({ ...target, ...patch } as Lead));
    if (actionLogText) showToast(actionLogText);
  };

  // Selection & Bulk actions
  const toggleSelectLead = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectSection = (sectionLeads: Lead[]) => {
    const sectionIds = sectionLeads.map((l) => l.id);
    const allSelected = sectionIds.length > 0 && sectionIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !sectionIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...sectionIds])));
    }
  };

  const handleBulkStatus = (newStatus: LeadStatus) => {
    const nowIso = new Date().toISOString();
    const idsToUpdate = [...selectedIds];
    const updatedSubset = leads
      .filter((l) => idsToUpdate.includes(l.id))
      .map((l) => ({
        ...l,
        status: newStatus,
        activityLog: [
          createActivityEntry(`Bulk update: Status changed to ${STATUS_LABELS[newStatus]}`, nowIso),
          ...(l.activityLog || [])
        ],
        updatedAt: nowIso
      }));
    const updatedMap = new Map(updatedSubset.map((l) => [l.id, l]));
    setLeads((prev) => prev.map((l) => updatedMap.get(l.id) || l));
    void syncToBackend(() => bulkUpdateStatusApi(idsToUpdate, newStatus, STATUS_LABELS[newStatus]));
    runRtdbSync(() => syncLeadsBatchRtdb(updatedSubset, false));
    showToast(`Updated ${idsToUpdate.length} contacts to ${STATUS_LABELS[newStatus]}.`);
    setSelectedIds([]);
  };

  const requestBulkDelete = () => {
    const idsToRemove = [...selectedIds];
    const count = idsToRemove.length;
    setConfirmState({
      title: `Delete ${count} selected contact${count > 1 ? 's' : ''}?`,
      description: 'All selected leads and their associated activity logs will be permanently deleted.',
      confirmLabel: `Delete ${count} Leads`,
      tone: 'danger',
      action: () => {
        setLeads((prev) => prev.filter((l) => !idsToRemove.includes(l.id)));
        if (inspectingLeadId && idsToRemove.includes(inspectingLeadId)) setInspectingLeadId(null);
        setSelectedIds([]);
        setConfirmState(null);
        markDeletedLocally(idsToRemove);
        void syncToBackend(() => bulkDeleteLeadsApi(idsToRemove));
        runRtdbSync(() => bulkDeleteLeadsRtdb(idsToRemove));
        showToast(`Deleted ${count} selected contacts.`);
      }
    });
  };

  const handleBulkExport = () => {
    const selectedLeads = leads.filter((l) => selectedIds.includes(l.id));
    exportLeadsToCsv(selectedLeads, `executive_selected_${selectedLeads.length}_leads.csv`);
    showToast(`Exported ${selectedLeads.length} selected leads.`);
  };

  const requestDeleteBatch = (batchId: string, batchName: string) => {
    setConfirmState({
      title: `Remove batch "${batchName}"?`,
      description: 'Every contact imported as part of this CSV batch will be removed from the workspace.',
      confirmLabel: 'Remove Batch',
      tone: 'danger',
      action: () => {
        const batchIdsToRemove = leads
          .filter((l) => {
            const uploadedAt = l.uploadedAt || l.createdAt;
            const dateKey = getLocalDateKey(uploadedAt);
            const derivedId = l.batchId || `legacy-${dateKey}-${l.source || 'csv'}`;
            return derivedId === batchId;
          })
          .map((l) => l.id);
        const batchIdSet = new Set(batchIdsToRemove);
        setLeads((prev) => prev.filter((l) => !batchIdSet.has(l.id)));
        if (selectedBatchId === batchId) setSelectedBatchId('all');
        if (lastImport?.batchId === batchId) setLastImport(null);
        setConfirmState(null);
        markDeletedLocally(batchIdsToRemove);
        void syncToBackend(() => deleteBatchApi(batchId));
        runRtdbSync(() => bulkDeleteLeadsRtdb(batchIdsToRemove));
        showToast(`Removed CSV batch "${batchName}".`);
      }
    });
  };

  const requestResetData = () => {
    setConfirmState({
      title: 'Restore Sample Leads?',
      description: 'Your current workspace leads will be replaced with the default Executive Plans sample contacts.',
      confirmLabel: 'Restore Sample Data',
      tone: 'warning',
      action: () => {
        setLeads(INITIAL_LEADS);
        setSelectedBatchId('all');
        setSelectedIds([]);
        setInspectingLeadId(null);
        setLastImport(null);
        setConfirmState(null);
        recentlyDeletedIdsRef.current.clear();
        void syncToBackend(() => restoreSampleLeadsApi()).then((serverLeads) => {
          const nextLeads = serverLeads || INITIAL_LEADS;
          if (serverLeads) setLeads(serverLeads);
          runRtdbSync(() => syncLeadsBatchRtdb(nextLeads, true));
        });
        showToast('Restored default executive sample leads.');
      }
    });
  };

  const requestClearAll = () => {
    setConfirmState({
      title: 'Clear Entire CRM Workspace?',
      description: 'This permanently removes every lead, note, and uploaded batch from database and local cache. This action cannot be undone.',
      confirmLabel: 'Delete All Data',
      tone: 'danger',
      action: () => {
        const allIds = leadsRef.current.map((l) => l.id);
        setLeads([]);
        setSelectedBatchId('all');
        setSelectedIds([]);
        setInspectingLeadId(null);
        setLastImport(null);
        setConfirmState(null);
        markDeletedLocally(allIds);
        void syncToBackend(() => clearAllLeadsApi());
        runRtdbSync(() => clearAllLeadsRtdb());
        showToast('All leads cleared.');
      }
    });
  };

  const clearAllFilters = () => {
    setActiveTab('all');
    setScopeFilter('all');
    setSelectedBatchId('all');
    setRecallSubFilter('all');
    setSearchInput('');
    setDebouncedSearch('');
  };

  const hasActiveFilters =
    activeTab !== 'all' ||
    scopeFilter !== 'all' ||
    selectedBatchId !== 'all' ||
    recallSubFilter !== 'all' ||
    searchInput.trim().length > 0;

  // Batch & stats memos
  const csvBatches = useMemo(() => summarizeCsvBatches(leads), [leads]);
  const todayBatches = useMemo(() => csvBatches.filter((b) => b.isToday), [csvBatches]);

  const stats: LeadStats = useMemo(() => {
    const todayKey = getLocalDateKey(new Date().toISOString());
    let uploadedToday = 0;
    let pending = 0;
    let interested = 0;
    let notInterested = 0;
    let recall = 0;
    let converted = 0;
    let recallsDueToday = 0;

    leads.forEach((l) => {
      if (isUploadedToday(l)) uploadedToday++;
      if (l.status === 'pending') pending++;
      else if (l.status === 'interested') interested++;
      else if (l.status === 'not_interested') notInterested++;
      else if (l.status === 'recall') {
        recall++;
        if (l.recallDate && getLocalDateKey(l.recallDate) === todayKey) {
          recallsDueToday++;
        }
      } else if (l.status === 'converted') converted++;
    });

    return {
      total: leads.length,
      uploadedToday,
      pending,
      interested,
      notInterested,
      recall,
      converted,
      recallsDueToday
    };
  }, [leads]);

  const todayPendingCount = useMemo(
    () => leads.filter((l) => isUploadedToday(l) && l.status === 'pending').length,
    [leads]
  );

  // Filtered & sorted leads (uses debouncedSearch)
  const filteredLeads = useMemo(() => {
    const result = leads.filter((lead) => {
      if (selectedBatchId !== 'all') {
        const uploadedAt = lead.uploadedAt || lead.createdAt;
        const dateKey = getLocalDateKey(uploadedAt);
        const derivedId = lead.batchId || `legacy-${dateKey}-${lead.source || 'csv'}`;
        if (derivedId !== selectedBatchId) return false;
      }

      if (scopeFilter !== 'all') {
        const svcs = lead.services || [];
        const matchesScope = svcs.some((s) => {
          if (scopeFilter === 'Web')
            return ['Web', 'Website', 'E-Commerce', 'UI/UX Design', '3D Experience'].includes(s);
          if (scopeFilter === 'App') return ['App', 'Mobile App'].includes(s);
          if (scopeFilter === 'Social Media')
            return ['Social Media', 'Branding', 'Marketing / SEO'].includes(s);
          return false;
        });
        if (!matchesScope) return false;
      }

      if (activeTab === 'today' && !isUploadedToday(lead)) return false;
      if (activeTab === 'pending' && lead.status !== 'pending') return false;
      if (activeTab === 'interested' && lead.status !== 'interested') return false;
      if (activeTab === 'recall') {
        if (lead.status !== 'recall') return false;
        if (recallSubFilter !== 'all') {
          const timing = getRecallTiming(lead.recallDate);
          if (recallSubFilter === 'overdue' && timing?.status !== 'overdue') return false;
          if (recallSubFilter === 'today' && timing?.status !== 'today') return false;
          if (recallSubFilter === 'upcoming' && timing?.status !== 'upcoming') return false;
        }
      }
      if (activeTab === 'not_interested' && lead.status !== 'not_interested') return false;
      if (activeTab === 'converted' && lead.status !== 'converted') return false;

      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        const matchesName = lead.name.toLowerCase().includes(q);
        const matchesPhone = lead.phone.toLowerCase().includes(q);
        const matchesEmail = lead.email?.toLowerCase().includes(q);
        const matchesCompany = lead.company?.toLowerCase().includes(q);
        const matchesNotes = lead.notes?.toLowerCase().includes(q);
        const matchesSource = (lead.batchName || lead.source || '').toLowerCase().includes(q);
        return Boolean(
          matchesName || matchesPhone || matchesEmail || matchesCompany || matchesNotes || matchesSource
        );
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'recall') {
        if (!a.recallDate && !b.recallDate) return 0;
        if (!a.recallDate) return 1;
        if (!b.recallDate) return -1;
        return new Date(a.recallDate).getTime() - new Date(b.recallDate).getTime();
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'status') {
        return a.status.localeCompare(b.status);
      }
      return 0;
    });

    return result;
  }, [leads, activeTab, scopeFilter, selectedBatchId, recallSubFilter, debouncedSearch, sortBy]);

  // Grouped sections
  const groupedSections = useMemo(() => {
    if (groupBy === 'none') {
      return [
        {
          key: 'all',
          title: 'All Matching Leads',
          subtitle: `${filteredLeads.length} contacts`,
          dotHex: '#00D6A0',
          leads: filteredLeads
        }
      ];
    }

    if (groupBy === 'date') {
      const map = new Map<string, Lead[]>();
      filteredLeads.forEach((lead) => {
        const key = getLocalDateKey(lead.uploadedAt || lead.createdAt) || 'earlier';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(lead);
      });

      const todayKey = getLocalDateKey(new Date().toISOString());
      return Array.from(map.entries())
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([dateKey, items]) => {
          const isToday = dateKey === todayKey;
          const contacted = items.filter((l) => l.status !== 'pending').length;
          return {
            key: `date-${dateKey}`,
            title: formatLocalDateLabel(dateKey),
            subtitle: isToday ? `Today's Upload • ${contacted}/${items.length} contacted` : `${contacted}/${items.length} contacted`,
            dotHex: isToday ? '#00D6A0' : '#3995FF',
            leads: items
          };
        });
    }

    const statusOrder: {
      status: LeadStatus;
      title: string;
      subtitle: string;
      dotHex: string;
    }[] = [
      { status: 'pending', title: 'Pending Calls', subtitle: 'Fresh leads awaiting outreach', dotHex: '#F5B51B' },
      { status: 'interested', title: 'Interested', subtitle: 'High-intent leads ready for proposal', dotHex: '#00D6A0' },
      { status: 'recall', title: 'Re-Call Queue', subtitle: 'Scheduled callbacks & follow-ups', dotHex: '#3995FF' },
      { status: 'converted', title: 'Converted', subtitle: 'Closed-won projects', dotHex: '#A855F7' },
      { status: 'not_interested', title: 'Cold / Not Interested', subtitle: 'Archived prospects', dotHex: '#EF4444' }
    ];

    return statusOrder
      .map((cfg) => ({
        key: `status-${cfg.status}`,
        title: cfg.title,
        subtitle: cfg.subtitle,
        dotHex: cfg.dotHex,
        leads: filteredLeads.filter((l) => l.status === cfg.status)
      }))
      .filter((sec) => sec.leads.length > 0);
  }, [filteredLeads, groupBy]);

  // Inspected drawer lead resolution
  const inspectingLead = useMemo(
    () => (inspectingLeadId ? leads.find((l) => l.id === inspectingLeadId) || null : null),
    [leads, inspectingLeadId]
  );

  const inspectingIndex = useMemo(() => {
    if (!inspectingLeadId) return -1;
    return filteredLeads.findIndex((l) => l.id === inspectingLeadId);
  }, [filteredLeads, inspectingLeadId]);

  const stepInspectedLead = (delta: -1 | 1) => {
    if (inspectingIndex < 0) return;
    const nextLead = filteredLeads[inspectingIndex + delta];
    if (nextLead) setInspectingLeadId(nextLead.id);
  };

  if (isAuthenticated && !firebaseAuthReady) {
    return (
      <div className="min-h-screen bg-[var(--crm-bg)] flex items-center justify-center">
        <span className="w-7 h-7 border-2 border-[#00D6A0]/30 border-t-[#00D6A0] rounded-full animate-spin" />
      </div>
    );
  }

  if (!canEnterCrm) {
    return <LeadAuthModal onSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="min-h-screen bg-[var(--crm-bg)] text-[var(--crm-text)] transition-colors duration-300 pb-24"
    >
      <SEO
        title="Executive Leads CRM | Executive Plans"
        description="High-velocity lead acquisition, CSV management, and pipeline workflow system."
      />

      {/* Hidden CSV Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`fixed top-18 right-5 z-[100] px-4 py-2.5 rounded-xl bg-[var(--crm-surface)] text-[var(--crm-text)] shadow-2xl border flex items-center gap-2.5 text-xs font-body font-medium max-w-sm ${
              toast.type === 'error'
                ? 'border-red-500/50'
                : toast.type === 'info'
                ? 'border-[#3995FF]/50'
                : 'border-[var(--crm-accent)]/50'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[var(--crm-accent)] shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Enterprise Workspace Container */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-6 md:pt-8">
        {/* ── WORKSPACE HEADER & ACTION STRIP ── */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6 pb-6 border-b border-[var(--crm-border)]">
          <div>
            <div className="flex items-center gap-2.5 mb-2 flex-wrap">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--crm-accent)]">
                Proprietary CRM Engine
              </span>
              <span className="w-1 h-1 rounded-full bg-[var(--crm-border-strong)]" />
              <span className="font-mono text-[10px] text-[var(--crm-muted)]">
                {stats.total} Total Records
              </span>
              <span className="w-1 h-1 rounded-full bg-[var(--crm-border-strong)]" />
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-mono text-[9px] font-semibold uppercase tracking-wider ${
                  backendStatus === 'connected'
                    ? 'bg-[#00D6A0]/10 border-[#00D6A0]/35 text-[var(--crm-accent)]'
                    : backendStatus === 'offline'
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                    : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[var(--crm-muted)]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    backendStatus === 'connected'
                      ? 'bg-[#00D6A0] animate-pulse'
                      : backendStatus === 'offline'
                      ? 'bg-amber-400'
                      : 'bg-[var(--crm-muted)]'
                  }`}
                />
                {backendStatus === 'connected'
                  ? 'SQLite API Live'
                  : backendStatus === 'offline'
                  ? 'Local Cache Mode'
                  : 'Connecting API...'}
              </span>
              {firebaseStatus !== 'unconfigured' && (
                <button
                  type="button"
                  onClick={() => {
                    if (!isRealtimeDbConfigured()) {
                      showToast('Firebase Web SDK + Analytics active (executive-plans).', 'info');
                      return;
                    }
                    void syncLeadsBatchRtdb(leadsRef.current, false).then((state) => {
                      applyRtdbResult(state);
                      if (state === 'connected') {
                        showToast(`Synced ${leadsRef.current.length} leads to Firebase Realtime Database.`, 'success');
                      } else if (state === 'locked') {
                        showToast(
                          'Realtime Database access denied by rules. Update RTDB Rules in Firebase Console or deploy database.rules.json.',
                          'error'
                        );
                      } else {
                        showToast('Could not reach Firebase Realtime Database.', 'error');
                      }
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-mono text-[9px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    firebaseStatus === 'connected'
                      ? 'bg-[#F5B51B]/10 border-[#F5B51B]/35 text-[#F5B51B]'
                      : firebaseStatus === 'locked'
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                      : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[var(--crm-muted)]'
                  }`}
                  title={
                    firebaseStatus === 'connected'
                      ? isRealtimeDbConfigured()
                        ? 'Realtime Database live synced — click to re-sync now'
                        : 'Cloud Firestore executive-plans synced'
                      : firebaseStatus === 'locked'
                      ? 'Realtime Database rules locked (PERMISSION_DENIED) — click for setup hint'
                      : 'Firebase Web SDK + Analytics active (executive-plans)'
                  }
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      firebaseStatus === 'connected'
                        ? 'bg-[#F5B51B] animate-pulse'
                        : firebaseStatus === 'locked'
                        ? 'bg-amber-400'
                        : 'bg-[#00D6A0]'
                    }`}
                  />
                  {firebaseStatus === 'connected'
                    ? isRealtimeDbConfigured()
                      ? 'RTDB Live'
                      : 'Firestore Cloud'
                    : firebaseStatus === 'locked'
                    ? 'RTDB Rules Locked'
                    : 'Firebase SDK'}
                </button>
              )}
              {firebaseUser?.email && (
                <span
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border bg-[var(--crm-surface)] border-[var(--crm-border)] font-mono text-[9px] text-[var(--crm-muted)] max-w-[200px] truncate"
                  title={`Verified account: ${firebaseUser.email}`}
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-[#00D6A0] shrink-0" />
                  <span className="truncate">{firebaseUser.email}</span>
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--crm-text)]">
              Executive Leads CRM
            </h1>
            <p className="font-body text-xs md:text-sm text-[var(--crm-muted)] mt-1 max-w-xl">
              Manage incoming CSV batches, prioritize follow-ups, and move high-value prospects to conversion.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {filteredLeads.some((l) => l.status === 'pending' || l.status === 'recall') && (
              <button
                type="button"
                onClick={() => setIsFocusQueueOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--crm-accent)] hover:brightness-110 text-[#080808] font-body text-xs font-semibold transition-all cursor-pointer"
                title="Launch 1-by-1 Focus Calling Mode"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  Call Queue ({filteredLeads.filter((l) => l.status === 'pending' || l.status === 'recall').length})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--crm-text)] text-[var(--crm-bg)] hover:opacity-90 font-body text-xs font-semibold transition-opacity cursor-pointer"
              title="Create Lead (Shortcut: N)"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Lead</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportLeadsToCsv(filteredLeads);
                showToast(`Exported ${filteredLeads.length} leads to CSV.`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--crm-surface)] hover:bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-text)] font-body text-xs font-medium transition-colors cursor-pointer"
              title="Export current filtered view"
            >
              <Download className="w-3.5 h-3.5 text-[var(--crm-muted)]" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadSampleCsv();
                showToast('Downloaded sample CSV template.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--crm-surface)] hover:bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-text)] font-body text-xs font-medium transition-colors cursor-pointer"
              title="Download CSV template"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--crm-accent)]" />
              <span className="hidden sm:inline">Sample CSV</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--crm-surface)] hover:border-red-500/40 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-red-400 font-body text-xs font-medium transition-colors cursor-pointer"
              title="Lock Passkey Gate (keeps verified email signed in)"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Lock</span>
            </button>

            {firebaseUser && (
              <button
                type="button"
                onClick={() => void handleFullSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--crm-surface)] hover:border-red-500/40 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-red-400 font-body text-xs font-medium transition-colors cursor-pointer"
                title="Sign out of verified Firebase Email & CRM"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {/* ── SECTION 4: CSV UPLOAD STUDIO & TODAY TRACKER ── */}
        <TodayUploadDetector
          isDragging={isDragging}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onBrowseClick={() => fileInputRef.current?.click()}
          uploadFeedback={uploadFeedback}
          todayLeadsCount={stats.uploadedToday}
          todayPendingCount={todayPendingCount}
          todayBatches={todayBatches}
          recentBatches={csvBatches}
          activeTab={activeTab}
          selectedBatchId={selectedBatchId}
          lastImport={lastImport}
          onSelectTodayTab={() => {
            setActiveTab(activeTab === 'today' ? 'all' : 'today');
            setSelectedBatchId('all');
          }}
          onSelectBatch={(batchId) => {
            setSelectedBatchId(batchId);
            if (batchId !== 'all') setActiveTab('all');
          }}
          onDeleteBatch={requestDeleteBatch}
        />

        {/* ── SECTION 3: 6 DASHBOARD KPI CARDS ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
          <MetricCard
            label="Total Pipeline"
            count={stats.total}
            total={stats.total}
            dotHex="#F5F5F5"
            supporting={stats.total > 0 ? `${stats.pending + stats.recall} active` : 'Empty'}
            icon={<LayoutGrid className="w-4 h-4 text-[var(--crm-muted)]" />}
            active={activeTab === 'all' && selectedBatchId === 'all'}
            onClick={() => {
              setActiveTab('all');
              setSelectedBatchId('all');
            }}
          />
          <MetricCard
            label="Uploaded Today"
            count={stats.uploadedToday}
            total={stats.total}
            dotHex="#00D6A0"
            supporting={
              stats.uploadedToday > 0
                ? todayPendingCount > 0
                  ? `${todayPendingCount} to call`
                  : 'All called'
                : 'No uploads'
            }
            icon={<CalendarCheck className="w-4 h-4 text-[var(--crm-accent)]" />}
            active={activeTab === 'today'}
            onClick={() => {
              setActiveTab(activeTab === 'today' ? 'all' : 'today');
              setSelectedBatchId('all');
            }}
          />
          <MetricCard
            label="Pending Calls"
            count={stats.pending}
            total={stats.total}
            dotHex="#F5B51B"
            icon={<Clock className="w-4 h-4 text-[#F5B51B]" />}
            active={activeTab === 'pending'}
            onClick={() => setActiveTab(activeTab === 'pending' ? 'all' : 'pending')}
          />
          <MetricCard
            label="Interested"
            count={stats.interested}
            total={stats.total}
            dotHex="#00D6A0"
            icon={<Flame className="w-4 h-4 text-[var(--crm-accent)]" />}
            active={activeTab === 'interested'}
            onClick={() => setActiveTab(activeTab === 'interested' ? 'all' : 'interested')}
          />
          <MetricCard
            label="Re-Calls Set"
            count={stats.recall}
            total={stats.total}
            dotHex="#3995FF"
            supporting={stats.recallsDueToday > 0 ? `${stats.recallsDueToday} due today` : undefined}
            icon={<Calendar className="w-4 h-4 text-[#3995FF]" />}
            active={activeTab === 'recall'}
            onClick={() => setActiveTab(activeTab === 'recall' ? 'all' : 'recall')}
          />
          <MetricCard
            label="Converted"
            count={stats.converted}
            total={stats.total}
            dotHex="#A855F7"
            supporting={stats.notInterested > 0 ? `${stats.notInterested} cold` : undefined}
            icon={<UserCheck className="w-4 h-4 text-purple-400" />}
            active={activeTab === 'converted'}
            onClick={() => setActiveTab(activeTab === 'converted' ? 'all' : 'converted')}
          />
        </div>

        {/* ── SECTION 5: INTERACTIVE PIPELINE FLOW ── */}
        <PipelineOverviewBar
          stats={stats}
          activeTab={activeTab}
          onSelectStage={(stage) => setActiveTab(activeTab === stage ? 'all' : stage)}
          onResetTab={() => setActiveTab('all')}
        />

        {/* ── PRIORITY RE-CALL COMMAND RADAR ── */}
        <RecallCommandRadar
          leads={leads}
          onCall={(phone) => {
            window.location.href = `tel:${phone}`;
          }}
          onWhatsApp={(lead) => setWhatsAppModalLead(lead)}
          onReschedule={handleQuickReschedule}
          onOpenScheduleModal={(lead) => setRecallModalLead(lead)}
          onCompleteRecall={handleCompleteRecall}
          onInspectLead={(lead) => setInspectingLeadId(lead.id)}
        />

        {/* ── SECTION 6: LEAD MANAGEMENT TOOLBAR ── */}
        <div className="rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] p-3.5 md:p-4 mb-5 flex flex-col gap-3">
          {/* Row 1: Stage Tabs + Debounced Search + 3-View Switcher */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0 scrollbar-none">
              <TabButton active={activeTab === 'all'} onClick={() => setActiveTab('all')} label="All Leads" count={stats.total} />
              <TabButton
                active={activeTab === 'today'}
                onClick={() => setActiveTab('today')}
                label="Today CSV"
                count={stats.uploadedToday}
                dotHex="#00D6A0"
              />
              <TabButton
                active={activeTab === 'pending'}
                onClick={() => setActiveTab('pending')}
                label="Pending"
                count={stats.pending}
                dotHex="#F5B51B"
              />
              <TabButton
                active={activeTab === 'interested'}
                onClick={() => setActiveTab('interested')}
                label="Interested"
                count={stats.interested}
                dotHex="#00D6A0"
              />
              <TabButton
                active={activeTab === 'recall'}
                onClick={() => setActiveTab('recall')}
                label="Re-Call"
                count={stats.recall}
                dotHex="#3995FF"
              />
              <TabButton
                active={activeTab === 'converted'}
                onClick={() => setActiveTab('converted')}
                label="Converted"
                count={stats.converted}
                dotHex="#A855F7"
              />
              <TabButton
                active={activeTab === 'not_interested'}
                onClick={() => setActiveTab('not_interested')}
                label="Cold"
                count={stats.notInterested}
                dotHex="#EF4444"
              />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Debounced Search Field */}
              <div className="relative flex-1 min-w-[210px] sm:w-64">
                <Search className="w-3.5 h-3.5 text-[var(--crm-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, phone, source, CSV..."
                  className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] focus:border-[var(--crm-accent)] text-xs font-body text-[var(--crm-text)] placeholder-[var(--crm-muted)] outline-none transition-colors"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setDebouncedSearch('');
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.2 rounded bg-[var(--crm-bg)] border border-[var(--crm-border)] font-mono text-[9px] text-[var(--crm-muted)]">
                    /
                  </kbd>
                )}
              </div>

              {/* 3-View Mode Switcher: List | Board | Table */}
              <div className="flex items-center rounded-xl bg-[var(--crm-surface-elevated)] p-0.5 border border-[var(--crm-border)] text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[var(--crm-text)] text-[var(--crm-bg)] font-semibold'
                      : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                  }`}
                  title="List View (Shortcut: 1)"
                >
                  <List className="w-3.5 h-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('board')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'board'
                      ? 'bg-[var(--crm-text)] text-[var(--crm-bg)] font-semibold'
                      : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                  }`}
                  title="Kanban Board View (Shortcut: 2)"
                >
                  <Columns3 className="w-3.5 h-3.5" />
                  <span>Board</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[var(--crm-text)] text-[var(--crm-bg)] font-semibold'
                      : 'text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
                  }`}
                  title="Data Table View (Shortcut: 3)"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Table</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Group By, Scope, CSV Selector, Sort, Clear Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--crm-border)] text-[11px] font-mono">
            <div className="flex items-center gap-3.5 flex-wrap">
              {/* Group By Control (for List & Table) */}
              {viewMode !== 'board' && (
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] uppercase tracking-wider text-[var(--crm-muted)] flex items-center gap-1 mr-1">
                    <Layers className="w-3 h-3" />
                    Group:
                  </span>
                  {(
                    [
                      { key: 'status', label: 'Status' },
                      { key: 'date', label: 'Upload Date' },
                      { key: 'none', label: 'Flat List' }
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setGroupBy(g.key)}
                      className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                        groupBy === g.key
                          ? 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border-strong)] text-[var(--crm-text)] font-semibold'
                          : 'border-transparent text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Scope Filters */}
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider text-[var(--crm-muted)] mr-1">Scope:</span>
                {(
                  [
                    { key: 'all', label: 'All', icon: null },
                    { key: 'Web', label: 'Web', icon: <Globe className="w-3 h-3" /> },
                    { key: 'App', label: 'App', icon: <Smartphone className="w-3 h-3" /> },
                    { key: 'Social Media', label: 'Social', icon: <Share2 className="w-3 h-3" /> }
                  ] as const
                ).map((sc) => (
                  <button
                    key={sc.key}
                    type="button"
                    onClick={() => setScopeFilter(sc.key)}
                    className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-colors cursor-pointer ${
                      scopeFilter === sc.key
                        ? 'bg-[var(--crm-accent)]/12 border-[var(--crm-accent)]/40 text-[var(--crm-accent)] font-semibold'
                        : 'border-transparent text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)]'
                    }`}
                  >
                    {sc.icon}
                    <span>{sc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2.5 py-1 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/15 text-red-400 text-[11px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear Filters</span>
                </button>
              )}

              {/* CSV Batch Selector */}
              {csvBatches.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setIsBatchMenuOpen((v) => !v);
                      setIsSortMenuOpen(false);
                    }}
                    className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                      selectedBatchId !== 'all'
                        ? 'bg-[var(--crm-accent)]/12 border-[var(--crm-accent)]/40 text-[var(--crm-accent)] font-semibold'
                        : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-text)]'
                    }`}
                  >
                    <FolderOpen className="w-3 h-3" />
                    <span className="truncate max-w-[140px]">
                      {selectedBatchId === 'all'
                        ? 'All CSV Files'
                        : csvBatches.find((b) => b.batchId === selectedBatchId)?.batchName || 'Selected File'}
                    </span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>

                  <AnimatePresence>
                    {isBatchMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsBatchMenuOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.97 }}
                          transition={{ duration: 0.14 }}
                          className="absolute right-0 top-full mt-1.5 z-50 w-64 rounded-xl bg-[var(--crm-surface)] border border-[var(--crm-border)] p-1 shadow-2xl flex flex-col gap-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBatchId('all');
                              setIsBatchMenuOpen(false);
                            }}
                            className={`px-2.5 py-2 rounded-lg text-left text-[11px] font-mono transition-colors cursor-pointer ${
                              selectedBatchId === 'all'
                                ? 'bg-[var(--crm-surface-elevated)] text-[var(--crm-accent)] font-semibold'
                                : 'text-[var(--crm-muted)] hover:bg-[var(--crm-surface-elevated)] hover:text-[var(--crm-text)]'
                            }`}
                          >
                            All CSV Files ({csvBatches.length})
                          </button>
                          {csvBatches.map((b) => (
                            <button
                              key={b.batchId}
                              type="button"
                              onClick={() => {
                                setSelectedBatchId(b.batchId);
                                setIsBatchMenuOpen(false);
                              }}
                              className={`px-2.5 py-2 rounded-lg text-left text-[11px] font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                selectedBatchId === b.batchId
                                  ? 'bg-[var(--crm-surface-elevated)] text-[var(--crm-accent)] font-semibold'
                                  : 'text-[var(--crm-muted)] hover:bg-[var(--crm-surface-elevated)] hover:text-[var(--crm-text)]'
                              }`}
                            >
                              <span className="truncate">
                                {b.isToday ? 'Today: ' : ''}
                                {b.batchName}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-[var(--crm-bg)] text-[10px] shrink-0">
                                {b.total}
                              </span>
                            </button>
                          ))}
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Custom Sort Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsSortMenuOpen((v) => !v);
                    setIsBatchMenuOpen(false);
                  }}
                  className="py-1.5 px-2.5 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)] border border-[var(--crm-border)] text-[11px] font-mono text-[var(--crm-text)] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 text-[var(--crm-accent)]" />
                  <span>
                    Sort:{' '}
                    {sortBy === 'newest'
                      ? 'Newest'
                      : sortBy === 'oldest'
                      ? 'Oldest'
                      : sortBy === 'recall'
                      ? 'Re-Call Time'
                      : sortBy === 'name'
                      ? 'Name (A-Z)'
                      : 'Status'}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>

                <AnimatePresence>
                  {isSortMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsSortMenuOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-full mt-1.5 z-50 w-44 rounded-xl bg-[var(--crm-surface)] border border-[var(--crm-border)] p-1 shadow-2xl flex flex-col gap-0.5"
                      >
                        {(
                          [
                            { key: 'newest', label: 'Newest First' },
                            { key: 'oldest', label: 'Oldest First' },
                            { key: 'name', label: 'Name (A-Z)' },
                            { key: 'status', label: 'Status' },
                            { key: 'recall', label: 'Re-Call Time' }
                          ] as const
                        ).map((s) => (
                          <button
                            key={s.key}
                            type="button"
                            onClick={() => {
                              setSortBy(s.key);
                              setIsSortMenuOpen(false);
                            }}
                            className={`px-2.5 py-2 rounded-lg text-left text-[11px] font-mono transition-colors cursor-pointer ${
                              sortBy === s.key
                                ? 'bg-[var(--crm-surface-elevated)] text-[var(--crm-accent)] font-semibold'
                                : 'text-[var(--crm-muted)] hover:bg-[var(--crm-surface-elevated)] hover:text-[var(--crm-text)]'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Re-call Sub-Filter Pills */}
        {activeTab === 'recall' && (
          <div className="flex items-center gap-1.5 mb-5 overflow-x-auto pb-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setRecallSubFilter('all')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                recallSubFilter === 'all'
                  ? 'bg-[#3995FF] border-[#3995FF] text-white font-semibold'
                  : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[var(--crm-muted)]'
              }`}
            >
              All Re-Calls
            </button>
            <button
              type="button"
              onClick={() => setRecallSubFilter('overdue')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                recallSubFilter === 'overdue'
                  ? 'bg-red-500 border-red-500 text-white font-semibold'
                  : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-red-400'
              }`}
            >
              Overdue
            </button>
            <button
              type="button"
              onClick={() => setRecallSubFilter('today')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                recallSubFilter === 'today'
                  ? 'bg-[#F5B51B] border-[#F5B51B] text-black font-semibold'
                  : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[#F5B51B]'
              }`}
            >
              Today Due
            </button>
            <button
              type="button"
              onClick={() => setRecallSubFilter('upcoming')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                recallSubFilter === 'upcoming'
                  ? 'bg-[#3995FF] border-[#3995FF] text-white font-semibold'
                  : 'bg-[var(--crm-surface)] border-[var(--crm-border)] text-[#3995FF]'
              }`}
            >
              Upcoming
            </button>
          </div>
        )}

        {/* ── LEADS DISPLAY CONTAINER (SKELETON / EMPTY / LIST / BOARD / TABLE) ── */}
        {isHydrating ? (
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[74px] rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] animate-pulse px-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--crm-surface-elevated)]" />
                  <div className="space-y-2">
                    <div className="w-36 h-3 rounded bg-[var(--crm-surface-elevated)]" />
                    <div className="w-24 h-2.5 rounded bg-[var(--crm-surface-elevated)]" />
                  </div>
                </div>
                <div className="hidden sm:block w-32 h-3 rounded bg-[var(--crm-surface-elevated)]" />
                <div className="w-24 h-7 rounded-lg bg-[var(--crm-surface-elevated)]" />
              </div>
            ))}
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="py-20 px-6 rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)] flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] flex items-center justify-center text-[var(--crm-muted)] mb-4">
              <HelpCircle className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold tracking-tight text-[var(--crm-text)]">
              No Leads Found
            </h3>
            <p className="font-body text-xs md:text-sm text-[var(--crm-muted)] max-w-sm mt-1 mb-6">
              {hasActiveFilters
                ? 'No contacts match your current search or filter combination.'
                : 'Import a CSV contact list or add a new lead to begin working your pipeline.'}
            </p>
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-4 py-2 rounded-xl bg-[var(--crm-accent)] text-[#080808] text-xs font-body font-semibold hover:brightness-110 transition-all cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[var(--crm-text)] text-[var(--crm-bg)] text-xs font-body font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Add New Lead
              </button>
              <button
                type="button"
                onClick={requestResetData}
                className="px-4 py-2 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-xs font-body font-medium text-[var(--crm-text)] hover:border-[var(--crm-border-strong)] transition-colors cursor-pointer"
              >
                Load Sample Data
              </button>
            </div>
          </div>
        ) : viewMode === 'board' ? (
          <LeadBoardView
            leads={filteredLeads}
            onStatusChange={updateLeadStatus}
            onScheduleRecall={(lead) => setRecallModalLead(lead)}
            onWhatsApp={(lead) => setWhatsAppModalLead(lead)}
            onInspect={(lead) => setInspectingLeadId(lead.id)}
            onEdit={(lead) => setEditingLead(lead)}
          />
        ) : (
          <div className="flex flex-col gap-6">
            {groupedSections.map((section) => {
              const isCollapsed = !!collapsedSections[section.key];
              const allSectionSelected =
                section.leads.length > 0 && section.leads.every((l) => selectedIds.includes(l.id));

              return (
                <section key={section.key} className="flex flex-col gap-2.5">
                  {groupBy !== 'none' && (
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedSections((prev) => ({
                          ...prev,
                          [section.key]: !prev[section.key]
                        }))
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] hover:bg-[var(--crm-surface-elevated)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: section.dotHex }}
                        />
                        <h2 className="font-display text-xs md:text-sm font-semibold uppercase tracking-wider text-[var(--crm-text)]">
                          {section.title}
                        </h2>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] font-mono text-[10px] font-semibold text-[var(--crm-text)]">
                          {section.leads.length}
                        </span>
                        <span className="hidden sm:inline font-body text-xs text-[var(--crm-muted)]">
                          — {section.subtitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--crm-muted)] shrink-0">
                        <span>{isCollapsed ? 'Expand' : 'Collapse'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                        />
                      </div>
                    </button>
                  )}

                  {!isCollapsed &&
                    (viewMode === 'list' ? (
                      <div className="flex flex-col gap-2">
                        {/* Aligned Structured Column Header Bar */}
                        <div className="hidden xl:grid xl:grid-cols-[24px_minmax(220px,1.55fr)_minmax(205px,1.15fr)_136px_175px_minmax(150px,1fr)_172px] items-center gap-3 px-4 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-[var(--crm-muted)]">
                          <div className="flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => toggleSelectSection(section.leads)}
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                                allSectionSelected
                                  ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                                  : 'border-[var(--crm-border-strong)] hover:border-[var(--crm-accent)]'
                              }`}
                              title="Select all in section"
                            >
                              {allSectionSelected && <CheckMark />}
                            </button>
                          </div>
                          <span>Contact & Source</span>
                          <span>Phone & Channels</span>
                          <span>Status</span>
                          <span>Follow-Up</span>
                          <span>Scope & Notes</span>
                          <span className="text-right">Actions</span>
                        </div>

                        <AnimatePresence mode="popLayout">
                          {section.leads.map((lead) => (
                            <LeadContactCard
                              key={lead.id}
                              lead={lead}
                              isSelected={selectedIds.includes(lead.id)}
                              onToggleSelect={() => toggleSelectLead(lead.id)}
                              onInspect={() => setInspectingLeadId(lead.id)}
                              onEdit={() => setEditingLead(lead)}
                              onDelete={() => requestDeleteLead(lead)}
                              onStatusChange={updateLeadStatus}
                              onScheduleRecall={() => setRecallModalLead(lead)}
                              onWhatsApp={() => setWhatsAppModalLead(lead)}
                              onTogglePriority={() => handleTogglePriority(lead)}
                              onPreviewImage={(src) => setLightboxImage(src)}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <LeadTableView
                        leads={section.leads}
                        selectedIds={selectedIds}
                        onToggleSelect={toggleSelectLead}
                        onToggleSelectAll={toggleSelectSection}
                        onStatusChange={updateLeadStatus}
                        onScheduleRecall={(lead) => setRecallModalLead(lead)}
                        onWhatsApp={(lead) => setWhatsAppModalLead(lead)}
                        onInspect={(lead) => setInspectingLeadId(lead.id)}
                        onEdit={(lead) => setEditingLead(lead)}
                        onDelete={requestDeleteLead}
                      />
                    ))}
                </section>
              );
            })}
          </div>
        )}

        {/* ── WORKSPACE FOOTER STRIP ── */}
        <div className="mt-12 pt-6 border-t border-[var(--crm-border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-body text-[var(--crm-muted)]">
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <span>
              Showing <strong className="text-[var(--crm-text)]">{filteredLeads.length}</strong> of{' '}
              <strong className="text-[var(--crm-text)]">{leads.length}</strong> contacts
            </span>
            <span className="hidden md:inline text-[var(--crm-border-strong)]">•</span>
            <span className="hidden md:inline font-mono text-[10px]">
              Shortcuts: <kbd className="px-1 rounded bg-[var(--crm-surface)] border border-[var(--crm-border)]">/</kbd> Search{' '}
              <kbd className="px-1 rounded bg-[var(--crm-surface)] border border-[var(--crm-border)] ml-1">N</kbd> Add{' '}
              <kbd className="px-1 rounded bg-[var(--crm-surface)] border border-[var(--crm-border)] ml-1">1-3</kbd> Views
            </span>
          </div>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <span className="font-mono text-[10px] hidden lg:inline">
              Developed by Prince Mehra &amp; Vishesh Nagar
            </span>
            <button
              type="button"
              onClick={requestResetData}
              className="flex items-center gap-1.5 hover:text-[var(--crm-text)] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
            <span className="text-[var(--crm-border-strong)]">•</span>
            <button
              type="button"
              onClick={requestClearAll}
              className="flex items-center gap-1.5 hover:text-red-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── FLOATING BULK ACTION BAR ── */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[var(--crm-surface)] border border-[var(--crm-accent)]/50 text-[var(--crm-text)] shadow-2xl flex items-center gap-2.5 flex-wrap justify-center max-w-[95vw]"
          >
            <span className="font-mono text-xs font-semibold text-[var(--crm-accent)] px-1.5">
              {selectedIds.length} Selected
            </span>
            <div className="h-4 w-px bg-[var(--crm-border)] hidden sm:block" />
            <button
              type="button"
              onClick={() => handleBulkStatus('interested')}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--crm-accent)]/12 hover:bg-[var(--crm-accent)] border border-[var(--crm-accent)]/35 text-[var(--crm-accent)] hover:text-[#080808] font-mono text-[11px] font-semibold cursor-pointer transition-colors"
            >
              Interested
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('recall')}
              className="px-2.5 py-1.5 rounded-lg bg-[#3995FF]/12 hover:bg-[#3995FF] border border-[#3995FF]/35 text-[#3995FF] hover:text-white font-mono text-[11px] font-semibold cursor-pointer transition-colors"
            >
              Re-Call
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('not_interested')}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/12 hover:bg-red-500 border border-red-500/35 text-red-400 hover:text-white font-mono text-[11px] font-semibold cursor-pointer transition-colors"
            >
              Cold
            </button>
            <button
              type="button"
              onClick={handleBulkExport}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)] border border-[var(--crm-border)] text-[var(--crm-text)] font-mono text-[11px] font-semibold cursor-pointer"
            >
              Export
            </button>
            <button
              type="button"
              onClick={requestBulkDelete}
              className="px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-mono text-[11px] font-semibold cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="p-1 rounded-lg text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
              title="Clear Selection"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── RIGHT-SIDE LEAD DETAILS DRAWER ── */}
      <AnimatePresence>
        {inspectingLead && (
          <LeadDetailsDrawer
            lead={inspectingLead}
            totalInView={filteredLeads.length}
            currentIndex={inspectingIndex}
            onStepLead={stepInspectedLead}
            onClose={() => setInspectingLeadId(null)}
            onEdit={() => setEditingLead(inspectingLead)}
            onDelete={() => requestDeleteLead(inspectingLead)}
            onStatusChange={updateLeadStatus}
            onScheduleRecall={() => setRecallModalLead(inspectingLead)}
            onWhatsApp={() => setWhatsAppModalLead(inspectingLead)}
            onQuickUpdate={handleLeadQuickUpdate}
            onPreviewImage={(src) => setLightboxImage(src)}
          />
        )}
      </AnimatePresence>

      {/* ── STRUCTURED ADD / EDIT LEAD INSPECTOR MODAL ── */}
      <AnimatePresence>
        {(isAddModalOpen || editingLead) && (
          <LeadInspectorModal
            lead={editingLead}
            onClose={() => {
              setIsAddModalOpen(false);
              setEditingLead(null);
            }}
            onSave={saveLead}
            onOpenWhatsApp={(l) => setWhatsAppModalLead(l)}
          />
        )}
      </AnimatePresence>

      {/* ── FOCUS CALL QUEUE MODAL ── */}
      <AnimatePresence>
        {isFocusQueueOpen && (
          <FocusCallQueueModal
            queue={filteredLeads.filter((l) => l.status === 'pending' || l.status === 'recall')}
            onClose={() => setIsFocusQueueOpen(false)}
            onUpdateLead={handleLeadQuickUpdate}
            onOpenWhatsApp={(l) => setWhatsAppModalLead(l)}
          />
        )}
      </AnimatePresence>

      {/* ── RECALL SCHEDULING MODAL ── */}
      <AnimatePresence>
        {recallModalLead && (
          <RecallScheduleModal
            lead={recallModalLead}
            onClose={() => setRecallModalLead(null)}
            onSave={(recallDate, recallNote) => saveRecall(recallModalLead.id, recallDate, recallNote)}
          />
        )}
      </AnimatePresence>

      {/* ── WHATSAPP FOLLOW-UP MODAL ── */}
      <AnimatePresence>
        {whatsAppModalLead && (
          <WhatsAppFollowUpModal
            lead={whatsAppModalLead}
            onClose={() => setWhatsAppModalLead(null)}
          />
        )}
      </AnimatePresence>

      {/* ── CONFIRMATION MODAL ── */}
      <AnimatePresence>
        {confirmState && (
          <ConfirmActionModal
            title={confirmState.title}
            description={confirmState.description}
            confirmLabel={confirmState.confirmLabel}
            tone={confirmState.tone}
            onConfirm={confirmState.action}
            onCancel={() => setConfirmState(null)}
          />
        )}
      </AnimatePresence>

      {/* ── FULLSCREEN PACKAGE IMAGE LIGHTBOX ── */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-2xl overflow-hidden border border-[#262626] bg-[#111111] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-black/75 hover:bg-red-500 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                title="Close Preview (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxImage}
                alt="Package Plan Reference"
                className="w-full max-h-[82vh] object-contain mx-auto bg-black"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   HELPER: CRISP KPI CARD & SEGMENT TAB
───────────────────────────────────────────────────────────── */

function CheckMark() {
  return (
    <svg viewBox="0 0 12 10" className="w-2.5 h-2.5 stroke-current fill-none stroke-[2]">
      <polyline points="1.5 5 4.5 8 10.5 2" />
    </svg>
  );
}

function MetricCard({
  label,
  count,
  total,
  dotHex,
  supporting,
  icon,
  active,
  onClick
}: {
  label: string;
  count: number;
  total: number;
  dotHex: string;
  supporting?: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={`min-h-[118px] p-4 rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col justify-between ${
        active
          ? 'bg-[var(--crm-surface-elevated)] border-[var(--crm-accent)]/60 ring-1 ring-[var(--crm-accent)]/25'
          : 'bg-[var(--crm-surface)] border-[var(--crm-border)] hover:bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-border-strong)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dotHex }} />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--crm-muted)] truncate">
            {label}
          </span>
        </div>
        <span className="w-7 h-7 rounded-lg bg-[var(--crm-bg)] border border-[var(--crm-border)] flex items-center justify-center shrink-0">
          {icon}
        </span>
      </div>

      <div className="flex items-end justify-between gap-2 pt-3">
        <div className="font-display text-2xl md:text-[28px] font-bold text-[var(--crm-text)] leading-none tracking-tight">
          <AnimatedCounter value={count} />
        </div>

        <span className="font-mono text-[10px] font-medium text-[var(--crm-muted)] truncate">
          {supporting || `${pct}%`}
        </span>
      </div>
    </motion.div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
  dotHex
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  dotHex?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap text-xs font-body font-medium ${
        active
          ? 'bg-[var(--crm-text)] border-[var(--crm-text)] text-[var(--crm-bg)] font-semibold'
          : 'bg-[var(--crm-surface-elevated)] border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:border-[var(--crm-border-strong)]'
      }`}
    >
      {dotHex && !active && (
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dotHex }} />
      )}
      <span>{label}</span>
      <span
        className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-semibold ${
          active
            ? 'bg-[var(--crm-bg)]/15 text-[var(--crm-bg)]'
            : 'bg-[var(--crm-bg)] text-[var(--crm-text)]'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPONENT: SMART RECALL SCHEDULE MODAL
───────────────────────────────────────────────────────────── */

function RecallScheduleModal({
  lead,
  onClose,
  onSave
}: {
  lead: Lead;
  onClose: () => void;
  onSave: (dateStr: string, noteStr: string) => void;
}) {
  const [date, setDate] = useState(() => {
    if (lead.recallDate) return lead.recallDate;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    return toLocalDateTimeValue(tomorrow);
  });
  const [note, setNote] = useState(lead.recallNote || '');

  const setPreset = (
    type:
      | '30m'
      | '1h'
      | '2h'
      | 'today_evening'
      | 'tomorrow_morning'
      | 'tomorrow_evening'
      | '2days'
      | 'next_week'
  ) => {
    const d = new Date();
    if (type === '30m') d.setTime(d.getTime() + 30 * 60 * 1000);
    else if (type === '1h') d.setTime(d.getTime() + 60 * 60 * 1000);
    else if (type === '2h') d.setTime(d.getTime() + 120 * 60 * 1000);
    else if (type === 'today_evening') {
      d.setHours(16, 30, 0, 0);
      if (d.getTime() < Date.now()) d.setTime(Date.now() + 60 * 60 * 1000);
    } else if (type === 'tomorrow_morning') {
      d.setDate(d.getDate() + 1);
      d.setHours(11, 0, 0, 0);
    } else if (type === 'tomorrow_evening') {
      d.setDate(d.getDate() + 1);
      d.setHours(16, 30, 0, 0);
    } else if (type === '2days') {
      d.setDate(d.getDate() + 2);
      d.setHours(11, 0, 0, 0);
    } else if (type === 'next_week') {
      d.setDate(d.getDate() + 7);
      d.setHours(11, 0, 0, 0);
    }
    setDate(toLocalDateTimeValue(d));
  };

  const addAgendaTag = (tag: string) => {
    setNote((prev) => (prev ? `${prev} • ${tag}` : tag));
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl p-6 bg-[var(--crm-surface)] border border-[var(--crm-border)] text-[var(--crm-text)] shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3995FF]/12 border border-[#3995FF]/30 text-[#3995FF] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold tracking-tight">Schedule Re-Call</h3>
              <p className="font-body text-xs text-[var(--crm-muted)]">
                {lead.name} {lead.company ? `• ${lead.company}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--crm-muted)] hover:text-[var(--crm-text)] hover:bg-[var(--crm-surface-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets */}
        <div className="mb-4">
          <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)] mb-2">
            Quick Timing Presets
          </label>
          <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono">
            {(
              [
                ['30m', '+30 Min'],
                ['1h', '+1 Hour'],
                ['2h', '+2 Hours'],
                ['today_evening', 'Today 4:30 PM'],
                ['tomorrow_morning', 'Tomorrow 11 AM'],
                ['tomorrow_evening', 'Tomorrow 4:30 PM'],
                ['2days', 'In 2 Days'],
                ['next_week', 'Next Week']
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPreset(k)}
                className="px-2.5 py-1 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[#3995FF]/50 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[#3995FF] transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)] mb-1.5">
              Callback Date & Time
            </label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] focus:border-[#3995FF] text-sm font-mono text-[var(--crm-text)] outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)]">
                Call Objective & Notes
              </label>
              <span className="text-[10px] font-mono text-[var(--crm-muted)]">Optional tags</span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              {[
                'Quote Walkthrough',
                'Budget Discussion',
                'Demo Presentation',
                'Decision Maker',
                'Contract Review',
                'Proposal Follow-up'
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addAgendaTag(tag)}
                  className="px-2 py-0.5 rounded bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[10px] font-mono text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                >
                  +{tag}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Discuss revised quote, confirm kickoff milestones..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] focus:border-[#3995FF] text-xs font-body text-[var(--crm-text)] placeholder-[var(--crm-muted)] outline-none resize-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] font-body text-xs font-semibold text-[var(--crm-text)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave(date, note)}
              className="flex-1 py-2.5 rounded-xl bg-[#3995FF] hover:brightness-110 text-white font-body text-xs font-semibold transition-all cursor-pointer"
            >
              Confirm Re-Call
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
