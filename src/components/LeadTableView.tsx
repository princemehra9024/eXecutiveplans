import React, { useMemo, useState } from 'react';
import {
  Phone,
  MessageCircle,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  Eye,
  Copy,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Lead, LeadStatus } from '../types/lead';
import StatusSelectMenu from './StatusSelectMenu';
import { getRecallTiming, isUploadedToday } from '../utils/leadCsv';

type TableSortField = 'name' | 'phone' | 'source' | 'status' | 'uploadDate' | 'recallDate';

interface LeadTableViewProps {
  leads: Lead[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: (leadsToToggle: Lead[]) => void;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onScheduleRecall: (lead: Lead) => void;
  onWhatsApp: (lead: Lead) => void;
  onInspect: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
}

export default function LeadTableView({
  leads,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onStatusChange,
  onScheduleRecall,
  onWhatsApp,
  onInspect,
  onEdit,
  onDelete
}: LeadTableViewProps) {
  const [sortField, setSortField] = useState<TableSortField | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSort = (field: TableSortField) => {
    if (sortField === field) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortField(null);
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedLeads = useMemo(() => {
    if (!sortField) return leads;
    const copy = [...leads];
    const mul = sortDir === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      if (sortField === 'name') return a.name.localeCompare(b.name) * mul;
      if (sortField === 'phone') return a.phone.localeCompare(b.phone) * mul;
      if (sortField === 'source') {
        const sa = a.batchName || a.source || a.company || '';
        const sb = b.batchName || b.source || b.company || '';
        return sa.localeCompare(sb) * mul;
      }
      if (sortField === 'status') return a.status.localeCompare(b.status) * mul;
      if (sortField === 'uploadDate') {
        const ta = new Date(a.uploadedAt || a.createdAt).getTime();
        const tb = new Date(b.uploadedAt || b.createdAt).getTime();
        return (ta - tb) * mul;
      }
      if (sortField === 'recallDate') {
        if (!a.recallDate && !b.recallDate) return 0;
        if (!a.recallDate) return 1;
        if (!b.recallDate) return -1;
        return (new Date(a.recallDate).getTime() - new Date(b.recallDate).getTime()) * mul;
      }
      return 0;
    });
    return copy;
  }, [leads, sortField, sortDir]);

  const allSelected = sortedLeads.length > 0 && sortedLeads.every((l) => selectedIds.includes(l.id));

  const renderSortIcon = (field: TableSortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[var(--crm-accent)]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[var(--crm-accent)]" />
    );
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-surface)]">
      <table className="w-full text-left border-collapse font-body text-xs min-w-[920px]">
        <thead>
          <tr className="border-b border-[var(--crm-border)] bg-[var(--crm-surface-elevated)] text-[10px] font-mono uppercase tracking-wider text-[var(--crm-muted)]">
            <th className="py-3 px-4 w-10">
              <button
                type="button"
                onClick={() => onToggleSelectAll(sortedLeads)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                  allSelected
                    ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                    : 'border-[var(--crm-border-strong)] hover:border-[var(--crm-accent)]'
                }`}
                title="Select all rows"
              >
                {allSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('name')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Contact Name</span>
                {renderSortIcon('name')}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('phone')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Phone</span>
                {renderSortIcon('phone')}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('source')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Source</span>
                {renderSortIcon('source')}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('status')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Status</span>
                {renderSortIcon('status')}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('uploadDate')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Upload Date</span>
                {renderSortIcon('uploadDate')}
              </button>
            </th>
            <th className="py-3 px-3">
              <button
                type="button"
                onClick={() => handleSort('recallDate')}
                className="flex items-center gap-1.5 hover:text-[var(--crm-text)] cursor-pointer"
              >
                <span>Callback</span>
                {renderSortIcon('recallDate')}
              </button>
            </th>
            <th className="py-3 px-3">Notes</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--crm-border)]">
          {sortedLeads.map((lead) => {
            const isSelected = selectedIds.includes(lead.id);
            const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
            const recallTiming = getRecallTiming(lead.recallDate);
            const uploadedToday = isUploadedToday(lead);
            const uploadDt = new Date(lead.uploadedAt || lead.createdAt);

            return (
              <tr
                key={lead.id}
                onClick={() => onInspect(lead)}
                className={`transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--crm-accent)]/[0.05]'
                    : 'hover:bg-[var(--crm-surface-elevated)]'
                }`}
              >
                <td
                  onClick={(e) => e.stopPropagation()}
                  className="py-3.5 px-4"
                >
                  <button
                    type="button"
                    onClick={() => onToggleSelect(lead.id)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--crm-accent)] border-[var(--crm-accent)] text-[#080808]'
                        : 'border-[var(--crm-border-strong)] hover:border-[var(--crm-accent)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </button>
                </td>

                <td className="py-3.5 px-3">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold text-xs md:text-sm text-[var(--crm-text)]">
                      {lead.name}
                    </span>
                    {uploadedToday && (
                      <span className="px-1.5 py-0.2 rounded bg-[var(--crm-accent)]/12 border border-[var(--crm-accent)]/30 text-[var(--crm-accent)] text-[9px] font-mono font-semibold uppercase">
                        Today
                      </span>
                    )}
                  </div>
                  {lead.company && (
                    <div className="text-[11px] text-[var(--crm-muted)] mt-0.5 truncate max-w-[180px]">
                      {lead.company}
                    </div>
                  )}
                </td>

                <td
                  onClick={(e) => e.stopPropagation()}
                  className="py-3.5 px-3"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-[var(--crm-text)]">{lead.phone}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.clipboard) navigator.clipboard.writeText(lead.phone).catch(() => {});
                        setCopiedId(lead.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="p-1 rounded text-[var(--crm-muted)] hover:text-[var(--crm-text)] cursor-pointer"
                      title="Copy Phone"
                    >
                      {copiedId === lead.id ? (
                        <Check className="w-3 h-3 text-[var(--crm-accent)]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  {lead.email && (
                    <div className="text-[10px] text-[var(--crm-muted)] truncate max-w-[160px]">{lead.email}</div>
                  )}
                </td>

                <td className="py-3.5 px-3 text-[var(--crm-muted)] font-mono text-[11px]">
                  <span className="truncate block max-w-[140px]">
                    {lead.batchName || lead.source || 'Direct Lead'}
                  </span>
                </td>

                <td
                  onClick={(e) => e.stopPropagation()}
                  className="py-3.5 px-3"
                >
                  <StatusSelectMenu
                    status={lead.status}
                    onChange={(s) => onStatusChange(lead.id, s)}
                    onScheduleRecall={() => onScheduleRecall(lead)}
                    hasRecallDate={!!lead.recallDate}
                    compact
                  />
                </td>

                <td className="py-3.5 px-3 font-mono text-[11px] text-[var(--crm-muted)] whitespace-nowrap">
                  <div>{uploadDt.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  <div className="text-[10px] opacity-75">
                    {uploadDt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>

                <td
                  onClick={(e) => e.stopPropagation()}
                  className="py-3.5 px-3"
                >
                  {recallTiming ? (
                    <button
                      type="button"
                      onClick={() => onScheduleRecall(lead)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-mono font-medium cursor-pointer ${
                        recallTiming.status === 'overdue'
                          ? 'bg-red-500/10 border-red-500/25 text-red-400'
                          : recallTiming.status === 'today'
                          ? 'bg-[#F5B51B]/10 border-[#F5B51B]/25 text-[#F5B51B]'
                          : 'bg-[#3995FF]/10 border-[#3995FF]/25 text-[#3995FF]'
                      }`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span className="truncate max-w-[110px]">{recallTiming.formattedTime}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onScheduleRecall(lead)}
                      className="text-[11px] font-mono text-[var(--crm-muted)] hover:text-[#3995FF] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Calendar className="w-3 h-3" />
                      <span>Set</span>
                    </button>
                  )}
                </td>

                <td className="py-3.5 px-3 max-w-[180px]">
                  <p className="truncate text-[var(--crm-muted)] text-[11px]">
                    {lead.recallNote || lead.notes || '—'}
                  </p>
                </td>

                <td
                  onClick={(e) => e.stopPropagation()}
                  className="py-3.5 px-4 text-right"
                >
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onInspect(lead)}
                      className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] hover:border-[var(--crm-accent)]/50 border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] flex items-center justify-center transition-colors cursor-pointer"
                      title="Quick View Drawer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={`tel:${lead.phone}`}
                      className="w-7 h-7 rounded-lg bg-[var(--crm-accent)]/10 hover:bg-[var(--crm-accent)] text-[var(--crm-accent)] hover:text-[#080808] flex items-center justify-center transition-colors"
                      title="Call"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                    {cleanPhone && (
                      <button
                        type="button"
                        onClick={() => onWhatsApp(lead)}
                        className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-accent)] flex items-center justify-center transition-colors cursor-pointer"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(lead)}
                      className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-muted)] hover:text-[var(--crm-text)] flex items-center justify-center transition-colors cursor-pointer"
                      title="Edit Lead"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(lead)}
                      className="w-7 h-7 rounded-lg bg-[var(--crm-surface-elevated)] hover:bg-red-500/15 border border-[var(--crm-border)] hover:border-red-500/35 text-[var(--crm-muted)] hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                      title="Delete Lead"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

