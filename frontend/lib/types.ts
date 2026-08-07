export type LeadStatus = "new" | "contacted" | "site_visit_scheduled" | "quoted" | "won" | "lost";
export type VisitStatus = "scheduled" | "completed" | "cancelled";
export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected";
export type ProjectStageName =
  | "feasibility"
  | "subsidy"
  | "roof_work"
  | "material"
  | "installation"
  | "testing"
  | "handover";
export type StageStatus = "pending" | "in_progress" | "completed";
export type CalendarEventType = "site_visit" | "installation" | "followup" | "testing" | "other";

export interface CurrentUser {
  id: string;
  email: string | null;
  name: string | null;
  role: string | null;
}

export interface Lead {
  id: string;
  lead_code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  interest_kw: number | null;
  source_id: string | null;
  district_id: string | null;
  assigned_to: string | null;
  status: LeadStatus;
  next_followup_date: string | null;
  notes: string | null;
  customer_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  district_id: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerDocument {
  id: string;
  customer_id: string;
  file_name: string;
  file_url: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface SiteVisit {
  id: string;
  visit_code: string;
  customer_id: string | null;
  lead_id: string | null;
  engineer_id: string | null;
  visit_date: string;
  status: VisitStatus;
  roof_type: string | null;
  building_type: string | null;
  roof_area_sqft: number | null;
  current_load_kw: number | null;
  proposed_capacity_kw: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteVisitPhoto {
  id: string;
  site_visit_id: string;
  file_url: string;
  created_at: string;
}

export interface QuotationItem {
  id: string;
  quotation_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  sort_order: number;
}

export interface Quotation {
  id: string;
  quotation_code: string;
  version: number;
  customer_id: string | null;
  lead_id: string | null;
  amount: number;
  status: QuotationStatus;
  valid_until: string | null;
  pdf_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  project_code: string;
  customer_id: string | null;
  quotation_id: string | null;
  system_capacity_kw: number | null;
  coordinator_id: string | null;
  engineer_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectStage {
  id: string;
  project_id: string;
  stage: ProjectStageName;
  status: StageStatus;
  sort_order: number;
  completed_at: string | null;
}

export interface ProjectActivity {
  id: string;
  project_id: string;
  description: string;
  created_by: string | null;
  created_at: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  rating: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  event_type: CalendarEventType;
  event_date: string;
  related_lead_id: string | null;
  related_project_id: string | null;
  related_site_visit_id: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Note {
  id: string;
  lead_id: string | null;
  customer_id: string | null;
  body: string;
  created_by: string | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  lead_id: string;
  followup_date: string;
  notes: string | null;
  is_done: boolean;
  created_by: string | null;
  created_at: string;
}

export interface ActivityLogEntry {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  description: string | null;
  actor_id: string | null;
  created_at: string;
}

export interface Company {
  id: string;
  name: string;
  logo_url: string | null;
  quotation_prefix: string;
  project_prefix: string;
  financial_year_start_month: number;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  permissions: Record<string, unknown>;
  created_at: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role_id: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface LookupItem {
  id: string;
  name: string;
  created_at: string;
}

export interface DashboardSummary {
  new_leads: number;
  active_projects: number;
  revenue: number;
  followups_due: number;
}
