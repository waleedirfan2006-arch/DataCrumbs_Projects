import type {
  DashboardKPIs,
  DateRangeKey,
  FunnelStageItem,
  KpiComparison,
  Lead,
  LeadGenerationPoint,
  LeadGenerationSeries,
  LeadsDashboardData,
  MonthlyTrendItem,
  ServiceChartItem,
  SourceChartItem,
  StatusChartItem,
  TimeGranularity,
} from "@/types/lead";

const EXPECTED_HEADERS = {
  leadId: ["lead_id", "lead id", "id"],
  clientName: ["client_name", "client name", "client"],
  serviceRequested: ["service_requested", "service requested", "service"],
  projectBudgetUsd: [
    "project_budget_usd",
    "project budget usd",
    "budget",
    "project_budget",
  ],
  leadSource: ["lead_source", "lead source", "source"],
  status: ["status", "lead_status", "stage"],
  createdDate: ["created_date", "created date", "date", "created_at"],
} as const;

const DATE_RANGE_DAYS: Record<Exclude<DateRangeKey, "all">, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "6m": 180,
  "1y": 365,
};

/**
 * Parses a currency or numeric string (e.g., "$12,500", "8500", "USD 3,200")
 * into a non-negative finite number. Returns 0 for missing or invalid values.
 */
export function parseBudget(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  }
  if (typeof raw !== "string") {
    return 0;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return 0;
  }
  const cleaned = trimmed.replace(/[^0-9.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") {
    return 0;
  }
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

/**
 * Normalizes lead status strings to canonical CRM labels while preserving
 * unrecognized non-empty statuses.
 */
export function normalizeStatus(raw: unknown): string {
  if (typeof raw !== "string") {
    return "Unknown";
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Unknown";
  }

  const lower = trimmed.toLowerCase().replace(/\s+/g, " ");
  if (lower === "new") return "New";
  if (lower === "in contact" || lower === "in-contact" || lower === "contacted") {
    return "In Contact";
  }
  if (lower === "closed won" || lower === "closed-won" || lower === "won") {
    return "Closed Won";
  }
  if (lower === "lost" || lower === "closed lost" || lower === "closed-lost") {
    return "Lost";
  }

  return trimmed;
}

function cleanString(raw: unknown, fallback = ""): string {
  if (raw === null || raw === undefined) {
    return fallback;
  }
  const str = String(raw).trim();
  return str.length > 0 ? str : fallback;
}

function findColumnIndex(
  normalizedHeaders: string[],
  candidates: readonly string[],
  fallbackIndex: number
): number {
  for (const candidate of candidates) {
    const idx = normalizedHeaders.indexOf(candidate);
    if (idx !== -1) {
      return idx;
    }
  }
  return fallbackIndex;
}

function parseLeadDate(dateStr: string): number | null {
  if (!dateStr) return null;
  const ts = Date.parse(dateStr);
  return Number.isFinite(ts) ? ts : null;
}

/**
 * Converts raw 2D spreadsheet rows (including header row) into structured Lead objects.
 */
export function parseSheetRows(rows: unknown[][]): Lead[] {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const headerRow = rows[0].map((cell) =>
    cleanString(cell).toLowerCase().replace(/\s+/g, " ")
  );

  const colMap = {
    leadId: findColumnIndex(headerRow, EXPECTED_HEADERS.leadId, 0),
    clientName: findColumnIndex(headerRow, EXPECTED_HEADERS.clientName, 1),
    serviceRequested: findColumnIndex(headerRow, EXPECTED_HEADERS.serviceRequested, 2),
    projectBudgetUsd: findColumnIndex(headerRow, EXPECTED_HEADERS.projectBudgetUsd, 3),
    leadSource: findColumnIndex(headerRow, EXPECTED_HEADERS.leadSource, 4),
    status: findColumnIndex(headerRow, EXPECTED_HEADERS.status, 5),
    createdDate: findColumnIndex(headerRow, EXPECTED_HEADERS.createdDate, 6),
  };

  const leads: Lead[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;

    const hasAnyContent = row.some((cell) => cleanString(cell) !== "");
    if (!hasAnyContent) continue;

    leads.push({
      leadId: cleanString(row[colMap.leadId], `LEAD-${i}`),
      clientName: cleanString(row[colMap.clientName], "Unnamed Client"),
      serviceRequested: cleanString(row[colMap.serviceRequested], "Unspecified"),
      projectBudgetUsd: parseBudget(row[colMap.projectBudgetUsd]),
      leadSource: cleanString(row[colMap.leadSource], "Other"),
      status: normalizeStatus(row[colMap.status]),
      createdDate: cleanString(row[colMap.createdDate], ""),
    });
  }

  return leads;
}

/**
 * Computes the reference anchor date for relative range filtering.
 * Uses the later of today and the newest valid lead date so ranges always behave intuitively.
 */
function getReferenceTimestamp(leads: Lead[]): number {
  let maxTs = Date.now();
  for (const lead of leads) {
    const ts = parseLeadDate(lead.createdDate);
    if (ts !== null && ts > maxTs) {
      maxTs = ts;
    }
  }
  return maxTs;
}

/**
 * Filters leads by the selected relative date range.
 */
export function filterLeadsByDateRange(
  leads: Lead[],
  range: DateRangeKey
): Lead[] {
  if (range === "all") return leads;
  const days = DATE_RANGE_DAYS[range];
  const refTs = getReferenceTimestamp(leads);
  const cutoffTs = refTs - days * 86_400_000;

  return leads.filter((lead) => {
    const ts = parseLeadDate(lead.createdDate);
    if (ts === null) return false;
    return ts >= cutoffTs && ts <= refTs + 86_400_000;
  });
}

function pctDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/**
 * Computes period-over-period percentage deltas when a bounded date range is selected
 * and the immediately preceding window contains real records.
 */
export function calculatePeriodComparison(
  currentLeads: Lead[],
  allLeads: Lead[],
  range: DateRangeKey
): KpiComparison {
  if (range === "all") {
    return {
      totalLeadsDelta: null,
      pipelineValueDelta: null,
      closedWonValueDelta: null,
      winRateDelta: null,
    };
  }

  const days = DATE_RANGE_DAYS[range];
  const refTs = getReferenceTimestamp(allLeads);
  const currentStartTs = refTs - days * 86_400_000;
  const prevStartTs = currentStartTs - days * 86_400_000;

  const previousLeads = allLeads.filter((lead) => {
    const ts = parseLeadDate(lead.createdDate);
    if (ts === null) return false;
    return ts >= prevStartTs && ts < currentStartTs;
  });

  if (previousLeads.length === 0) {
    return {
      totalLeadsDelta: null,
      pipelineValueDelta: null,
      closedWonValueDelta: null,
      winRateDelta: null,
    };
  }

  const cur = calculateKPIs(currentLeads);
  const prev = calculateKPIs(previousLeads);

  return {
    totalLeadsDelta: pctDelta(cur.totalLeads, prev.totalLeads),
    pipelineValueDelta: pctDelta(cur.pipelineValue, prev.pipelineValue),
    closedWonValueDelta: pctDelta(cur.closedWonValue, prev.closedWonValue),
    winRateDelta:
      prev.closedWonCount + prev.lostCount > 0
        ? Math.round((cur.winRate - prev.winRate) * 10) / 10
        : null,
  };
}

/**
 * Computes the four core CRM KPIs from live lead records:
 * 1. Total Leads: count all leads
 * 2. Pipeline Value: sum budgets for New and In Contact leads
 * 3. Closed Won Value: sum budgets for Closed Won leads
 * 4. Win Rate: (Closed Won Deals / (Closed Won Deals + Lost Deals)) * 100
 */
export function calculateKPIs(leads: Lead[]): DashboardKPIs {
  let pipelineValue = 0;
  let pipelineCount = 0;
  let closedWonValue = 0;
  let closedWonCount = 0;
  let lostCount = 0;

  for (const lead of leads) {
    if (lead.status === "New" || lead.status === "In Contact") {
      pipelineValue += lead.projectBudgetUsd;
      pipelineCount += 1;
    } else if (lead.status === "Closed Won") {
      closedWonValue += lead.projectBudgetUsd;
      closedWonCount += 1;
    } else if (lead.status === "Lost") {
      lostCount += 1;
    }
  }

  const decidedDeals = closedWonCount + lostCount;
  const winRate =
    decidedDeals > 0
      ? Math.round((closedWonCount / decidedDeals) * 1000) / 10
      : 0;

  return {
    totalLeads: leads.length,
    pipelineValue,
    closedWonValue,
    winRate,
    closedWonCount,
    lostCount,
    pipelineCount,
  };
}

/**
 * Aggregates lead counts and total budget by Lead_Source, sorted by budget & count descending.
 */
export function aggregateBySource(leads: Lead[]): SourceChartItem[] {
  const map = new Map<string, { count: number; totalBudget: number }>();

  for (const lead of leads) {
    const key = lead.leadSource || "Other";
    const current = map.get(key) ?? { count: 0, totalBudget: 0 };
    current.count += 1;
    current.totalBudget += lead.projectBudgetUsd;
    map.set(key, current);
  }

  return Array.from(map.entries())
    .map(([source, data]) => ({
      source,
      count: data.count,
      totalBudget: data.totalBudget,
    }))
    .sort((a, b) => b.totalBudget - a.totalBudget || b.count - a.count);
}

const STATUS_ORDER: Record<string, number> = {
  New: 1,
  "In Contact": 2,
  "Closed Won": 3,
  Lost: 4,
};

/**
 * Aggregates lead counts, total budgets, and percentages by Status.
 */
export function aggregateByStatus(leads: Lead[]): StatusChartItem[] {
  const total = leads.length;
  if (total === 0) return [];

  const map = new Map<string, { count: number; totalBudget: number }>();
  for (const lead of leads) {
    const key = lead.status || "Unknown";
    const current = map.get(key) ?? { count: 0, totalBudget: 0 };
    current.count += 1;
    current.totalBudget += lead.projectBudgetUsd;
    map.set(key, current);
  }

  return Array.from(map.entries())
    .map(([status, data]) => ({
      status,
      count: data.count,
      totalBudget: data.totalBudget,
      percentage: Math.round((data.count / total) * 1000) / 10,
    }))
    .sort((a, b) => {
      const orderA = STATUS_ORDER[a.status] ?? 99;
      const orderB = STATUS_ORDER[b.status] ?? 99;
      return orderA - orderB || b.count - a.count;
    });
}

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

function toUtcMidnight(ts: number): number {
  const d = new Date(ts);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function formatDayShort(ts: number): string {
  const d = new Date(ts);
  return `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function formatWeekRangeLabel(startTs: number, endTs: number): string {
  const s = new Date(startTs);
  const e = new Date(endTs);
  const sMonth = MONTH_SHORT[s.getUTCMonth()];
  const eMonth = MONTH_SHORT[e.getUTCMonth()];
  if (s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth()) {
    return `${sMonth} ${s.getUTCDate()}–${e.getUTCDate()}`;
  }
  return `${sMonth} ${s.getUTCDate()}–${eMonth} ${e.getUTCDate()}`;
}

function formatMonthLong(year: number, monthIndex: number): string {
  return `${MONTH_SHORT[monthIndex]} ${year}`;
}

/**
 * Aggregates leads into adaptive time buckets based on the filtered data's date span:
 * - daily for up to 14 days
 * - weekly for up to 3 months (~92 days)
 * - monthly beyond 3 months
 * Periods with zero leads are included explicitly so trends stay continuous.
 */
export function aggregateLeadGeneration(leads: Lead[]): LeadGenerationSeries {
  const datedLeads: { lead: Lead; utcMs: number }[] = [];

  for (const lead of leads) {
    const ts = parseLeadDate(lead.createdDate);
    if (ts !== null) {
      datedLeads.push({ lead, utcMs: toUtcMidnight(ts) });
    }
  }

  if (datedLeads.length === 0) {
    return {
      granularity: "day",
      subtitle: "Lead volume and budget by day",
      points: [],
    };
  }

  let minMs = datedLeads[0].utcMs;
  let maxMs = datedLeads[0].utcMs;
  for (const item of datedLeads) {
    if (item.utcMs < minMs) minMs = item.utcMs;
    if (item.utcMs > maxMs) maxMs = item.utcMs;
  }

  const DAY_MS = 86_400_000;
  const spanDays = Math.round((maxMs - minMs) / DAY_MS) + 1;

  let granularity: TimeGranularity;
  let subtitle: string;
  if (spanDays <= 14) {
    granularity = "day";
    subtitle = "Lead volume and budget by day";
  } else if (spanDays <= 92) {
    granularity = "week";
    subtitle = "Lead volume and budget by week";
  } else {
    granularity = "month";
    subtitle = "Lead volume and budget by month";
  }

  const buckets = new Map<string, LeadGenerationPoint>();

  if (granularity === "day") {
    for (let cursor = minMs; cursor <= maxMs; cursor += DAY_MS) {
      const d = new Date(cursor);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        periodKey: key,
        label: formatDayShort(cursor),
        tooltipLabel: `${formatDayShort(cursor)}, ${d.getUTCFullYear()}`,
        count: 0,
        totalBudget: 0,
      });
    }

    for (const { lead, utcMs } of datedLeads) {
      const key = new Date(utcMs).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.count += 1;
        bucket.totalBudget += lead.projectBudgetUsd;
      }
    }
  } else if (granularity === "week") {
    const WEEK_MS = 7 * DAY_MS;
    const totalWeeks = Math.floor((maxMs - minMs) / WEEK_MS) + 1;

    for (let w = 0; w < totalWeeks; w++) {
      const startMs = minMs + w * WEEK_MS;
      const endMs = startMs + 6 * DAY_MS;
      const key = new Date(startMs).toISOString().slice(0, 10);
      const rangeLabel = formatWeekRangeLabel(startMs, endMs);
      const year = new Date(endMs).getUTCFullYear();
      buckets.set(key, {
        periodKey: key,
        label: rangeLabel,
        tooltipLabel: `${rangeLabel}, ${year}`,
        count: 0,
        totalBudget: 0,
      });
    }

    for (const { lead, utcMs } of datedLeads) {
      const wIdx = Math.floor((utcMs - minMs) / WEEK_MS);
      const startMs = minMs + wIdx * WEEK_MS;
      const key = new Date(startMs).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.count += 1;
        bucket.totalBudget += lead.projectBudgetUsd;
      }
    }
  } else {
    const minDate = new Date(minMs);
    const maxDate = new Date(maxMs);
    let year = minDate.getUTCFullYear();
    let month = minDate.getUTCMonth();
    const endYear = maxDate.getUTCFullYear();
    const endMonth = maxDate.getUTCMonth();

    while (year < endYear || (year === endYear && month <= endMonth)) {
      const key = `${year}-${String(month + 1).padStart(2, "0")}`;
      const label = formatMonthLong(year, month);
      buckets.set(key, {
        periodKey: key,
        label,
        tooltipLabel: label,
        count: 0,
        totalBudget: 0,
      });
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }

    for (const { lead, utcMs } of datedLeads) {
      const d = new Date(utcMs);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.count += 1;
        bucket.totalBudget += lead.projectBudgetUsd;
      }
    }
  }

  return {
    granularity,
    subtitle,
    points: Array.from(buckets.values()),
  };
}

/**
 * Aggregates leads by month (YYYY-MM) for trend charts.
 */
export function aggregateMonthlyTrends(leads: Lead[]): MonthlyTrendItem[] {
  const map = new Map<
    string,
    { label: string; count: number; totalBudget: number; wonBudget: number }
  >();

  for (const lead of leads) {
    const ts = parseLeadDate(lead.createdDate);
    if (ts === null) continue;
    const d = new Date(ts);
    const year = d.getUTCFullYear();
    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
    const key = `${year}-${month}`;
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });

    const cur = map.get(key) ?? {
      label,
      count: 0,
      totalBudget: 0,
      wonBudget: 0,
    };
    cur.count += 1;
    cur.totalBudget += lead.projectBudgetUsd;
    if (lead.status === "Closed Won") {
      cur.wonBudget += lead.projectBudgetUsd;
    }
    map.set(key, cur);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, data]) => ({
      monthKey,
      ...data,
    }));
}

/**
 * Aggregates leads by Service_Requested sorted by count and budget descending.
 */
export function aggregateByService(leads: Lead[]): ServiceChartItem[] {
  const map = new Map<string, { count: number; totalBudget: number }>();

  for (const lead of leads) {
    const key = lead.serviceRequested || "Unspecified";
    const cur = map.get(key) ?? { count: 0, totalBudget: 0 };
    cur.count += 1;
    cur.totalBudget += lead.projectBudgetUsd;
    map.set(key, cur);
  }

  return Array.from(map.entries())
    .map(([service, data]) => ({
      service,
      count: data.count,
      totalBudget: data.totalBudget,
    }))
    .sort((a, b) => b.count - a.count || b.totalBudget - a.totalBudget);
}

/**
 * Builds the Sales Pipeline Funnel stages with counts, budget values, and shares.
 */
export function aggregatePipelineFunnel(leads: Lead[]): FunnelStageItem[] {
  const total = leads.length;
  const totalBudget = leads.reduce((sum, l) => sum + l.projectBudgetUsd, 0);

  const byStage = new Map<string, { count: number; totalBudget: number }>();
  for (const stage of ["New", "In Contact", "Closed Won", "Lost"]) {
    byStage.set(stage, { count: 0, totalBudget: 0 });
  }

  for (const lead of leads) {
    const entry = byStage.get(lead.status);
    if (entry) {
      entry.count += 1;
      entry.totalBudget += lead.projectBudgetUsd;
    }
  }

  const pct = (count: number) =>
    total > 0 ? Math.round((count / total) * 1000) / 10 : 0;

  return [
    {
      stage: "All Leads",
      statusKey: null,
      count: total,
      totalBudget,
      percentage: total > 0 ? 100 : 0,
    },
    {
      stage: "New",
      statusKey: "New",
      count: byStage.get("New")!.count,
      totalBudget: byStage.get("New")!.totalBudget,
      percentage: pct(byStage.get("New")!.count),
    },
    {
      stage: "In Contact",
      statusKey: "In Contact",
      count: byStage.get("In Contact")!.count,
      totalBudget: byStage.get("In Contact")!.totalBudget,
      percentage: pct(byStage.get("In Contact")!.count),
    },
    {
      stage: "Closed Won",
      statusKey: "Closed Won",
      count: byStage.get("Closed Won")!.count,
      totalBudget: byStage.get("Closed Won")!.totalBudget,
      percentage: pct(byStage.get("Closed Won")!.count),
    },
    {
      stage: "Lost",
      statusKey: "Lost",
      count: byStage.get("Lost")!.count,
      totalBudget: byStage.get("Lost")!.totalBudget,
      percentage: pct(byStage.get("Lost")!.count),
    },
  ];
}

/**
 * Returns the most recent N leads, ordered by Created_Date descending
 * (falling back to reverse sheet order when dates are missing or equal).
 */
export function getRecentLeads(leads: Lead[], limit = 5): Lead[] {
  const indexed = leads.map((lead, idx) => ({
    lead,
    idx,
    timestamp: parseLeadDate(lead.createdDate) ?? Number.NaN,
  }));

  indexed.sort((a, b) => {
    const aValid = Number.isFinite(a.timestamp);
    const bValid = Number.isFinite(b.timestamp);
    if (aValid && bValid && a.timestamp !== b.timestamp) {
      return b.timestamp - a.timestamp;
    }
    if (aValid !== bValid) {
      return aValid ? -1 : 1;
    }
    return b.idx - a.idx;
  });

  return indexed.slice(0, limit).map((item) => item.lead);
}

/**
 * Builds the complete dashboard payload from parsed Lead rows.
 */
export function buildDashboardData(
  leads: Lead[],
  sheetName: string
): LeadsDashboardData {
  return {
    leads,
    kpis: calculateKPIs(leads),
    bySource: aggregateBySource(leads),
    byStatus: aggregateByStatus(leads),
    recentLeads: getRecentLeads(leads, 5),
    lastUpdated: new Date().toISOString(),
    sheetName,
  };
}
