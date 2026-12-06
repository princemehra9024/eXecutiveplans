export type LeadStatus = 'pending' | 'interested' | 'not_interested' | 'recall' | 'converted';
export type LeadPriority = 'high' | 'medium' | 'low';

export interface LeadActivity {
  id: string;
  action: string;
  timestamp: string;
}

export interface AlternateContact {
  id: string;
  name: string;
  phone: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  alternateContacts?: AlternateContact[];
  email?: string;
  company?: string;
  status: LeadStatus;
  priority?: LeadPriority;
  services?: string[];
  packageName?: string;
  budget?: string;
  packageImage?: string;
  notes?: string;
  recallDate?: string; // ISO string or YYYY-MM-DDTHH:mm
  recallNote?: string;
  activityLog?: LeadActivity[];
  createdAt: string;
  updatedAt: string;
  source?: string;
  batchId?: string;
  batchName?: string;
  uploadedAt?: string;
}

export interface LeadStats {
  total: number;
  uploadedToday: number;
  pending: number;
  interested: number;
  notInterested: number;
  recall: number;
  converted: number;
  recallsDueToday: number;
}

export interface CsvImportResult {
  newLeads: Lead[];
  duplicateCount: number;
  totalParsed: number;
  batchId: string;
  batchName: string;
  uploadedAt: string;
}

export interface CsvBatchSummary {
  batchId: string;
  batchName: string;
  uploadedAt: string;
  isToday: boolean;
  total: number;
  contacted: number;
  pending: number;
  interested: number;
}

