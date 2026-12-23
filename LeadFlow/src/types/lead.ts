export type KnownLeadStatus = "New" | "In Contact" | "Closed Won" | "Lost";

export type DateRangeKey = "all" | "7d" | "30d" | "90d" | "6m" | "1y";

export type NavSection =
  | "overview"
  | "analytics"
  | "leads"
  | "pipeline"
  | "reports"
  | "settings";

export interface Lead {
  leadId: string;
  clientName: string;
  serviceRequested: string;
  projectBudgetUsd: number;
  leadSource: string;
  status: string;
  createdDate: string;
}

export interface DashboardKPIs {
  totalLeads: number;
  pipelineValue: number;
  closedWonValue: number;
  winRate: number;
  closedWonCount: number;
  lostCount: number;
  pipelineCount: number;
}

export interface KpiComparison {
  totalLeadsDelta: number | null;
  pipelineValueDelta: number | null;
  closedWonValueDelta: number | null;
  winRateDelta: number | null;
}

export interface SourceChartItem {
  source: string;
  count: number;
  totalBudget: number;
}

export interface StatusChartItem {
  status: string;
  count: number;
  totalBudget: number;
  percentage: number;
}

export type TimeGranularity = "day" | "week" | "month";

export interface LeadGenerationPoint {
  periodKey: string;
  label: string;
  tooltipLabel: string;
  count: number;
  totalBudget: number;
}

export interface LeadGenerationSeries {
  granularity: TimeGranularity;
  subtitle: string;
  points: LeadGenerationPoint[];
}

export interface MonthlyTrendItem {
  monthKey: string;
  label: string;
  count: number;
  totalBudget: number;
  wonBudget: number;
}

export interface ServiceChartItem {
  service: string;
  count: number;
  totalBudget: number;
}

export interface FunnelStageItem {
  stage: string;
  statusKey: string | null;
  count: number;
  totalBudget: number;
  percentage: number;
}

export interface LeadsDashboardData {
  leads: Lead[];
  kpis: DashboardKPIs;
  bySource: SourceChartItem[];
  byStatus: StatusChartItem[];
  recentLeads: Lead[];
  lastUpdated: string;
  sheetName: string;
}

export interface LeadsApiErrorResponse {
  error: string;
  code?: string;
  details?: string;
}

export interface ActiveFilters {
  dateRange: DateRangeKey;
  status: string | null;
  source: string | null;
  service: string | null;
}
