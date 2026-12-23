"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Inbox, RefreshCw, X } from "lucide-react";
import {
  LeadGenerationChart,
  PipelineFunnelChart,
  PopularServicesChart,
  SourcePerformanceChart,
  StatusDonutChart,
} from "@/components/AnalyticsCharts";
import { DashboardHeader } from "@/components/DashboardHeader";
import { KpiCards } from "@/components/KpiCards";
import { LeadDetailDrawer } from "@/components/LeadDetailDrawer";
import { LeadsTable } from "@/components/LeadsTable";
import { PipelineBoard } from "@/components/PipelineBoard";
import { ReportsView } from "@/components/ReportsView";
import { SettingsView } from "@/components/SettingsView";
import { Sidebar } from "@/components/Sidebar";
import {
  aggregateByService,
  aggregateBySource,
  aggregateByStatus,
  aggregateLeadGeneration,
  aggregatePipelineFunnel,
  calculateKPIs,
  calculatePeriodComparison,
  filterLeadsByDateRange,
  getRecentLeads,
} from "@/lib/kpi-calculations";
import type {
  DateRangeKey,
  Lead,
  LeadsApiErrorResponse,
  LeadsDashboardData,
  NavSection,
} from "@/types/lead";

const AUTO_REFRESH_INTERVAL_MS = 30_000;

function DarkSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-36 rounded-2xl border border-white/[0.06] bg-[#18181C] p-5"
          >
            <div className="h-3 w-24 rounded bg-white/[0.08]" />
            <div className="mt-4 h-8 w-32 rounded bg-white/[0.1]" />
            <div className="mt-5 h-3 w-28 rounded bg-white/[0.06]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl border border-white/[0.06] bg-[#18181C] lg:col-span-7" />
        <div className="h-80 rounded-2xl border border-white/[0.06] bg-[#18181C] lg:col-span-5" />
      </div>
      <div className="h-72 rounded-2xl border border-white/[0.06] bg-[#18181C]" />
    </div>
  );
}

export function DashboardClient() {
  const [data, setData] = useState<LeadsDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [dateRange, setDateRange] = useState<DateRangeKey>("all");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [serviceFilter, setServiceFilter] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const fetchLeads = useCallback(async () => {
    try {
      const response = await fetch("/api/leads", {
        method: "GET",
        cache: "no-store",
      });

      const payload = (await response.json()) as
        | LeadsDashboardData
        | LeadsApiErrorResponse;

      if (!response.ok) {
        const errPayload = payload as LeadsApiErrorResponse;
        throw new Error(
          errPayload.error || `Failed to load leads (HTTP ${response.status})`
        );
      }

      setData(payload as LeadsDashboardData);
      setError(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to connect to the leads API.";
      setError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const response = await fetch("/api/leads", {
          method: "GET",
          cache: "no-store",
        });

        const payload = (await response.json()) as
          | LeadsDashboardData
          | LeadsApiErrorResponse;

        if (!active) return;

        if (!response.ok) {
          const errPayload = payload as LeadsApiErrorResponse;
          throw new Error(
            errPayload.error || `Failed to load leads (HTTP ${response.status})`
          );
        }

        setData(payload as LeadsDashboardData);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the leads API."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadInitial();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const intervalId = window.setInterval(() => {
      handleRefresh();
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [autoRefresh, handleRefresh]);

  const allLeads = useMemo(() => data?.leads ?? [], [data]);

  // Step 1: Date range filter
  const dateFilteredLeads = useMemo(
    () => filterLeadsByDateRange(allLeads, dateRange),
    [allLeads, dateRange]
  );

  // Step 2: Cross-filter by chart selections (status / source / service)
  const activeFilteredLeads = useMemo(() => {
    return dateFilteredLeads.filter((lead) => {
      if (statusFilter && lead.status !== statusFilter) return false;
      if (sourceFilter && lead.leadSource !== sourceFilter) return false;
      if (serviceFilter && lead.serviceRequested !== serviceFilter) return false;
      return true;
    });
  }, [dateFilteredLeads, statusFilter, sourceFilter, serviceFilter]);

  const kpis = useMemo(
    () => calculateKPIs(activeFilteredLeads),
    [activeFilteredLeads]
  );
  const comparison = useMemo(
    () => calculatePeriodComparison(dateFilteredLeads, allLeads, dateRange),
    [dateFilteredLeads, allLeads, dateRange]
  );

  const bySource = useMemo(
    () => aggregateBySource(activeFilteredLeads),
    [activeFilteredLeads]
  );
  const byStatus = useMemo(
    () => aggregateByStatus(dateFilteredLeads),
    [dateFilteredLeads]
  );
  const leadGenerationSeries = useMemo(
    () => aggregateLeadGeneration(activeFilteredLeads),
    [activeFilteredLeads]
  );
  const byService = useMemo(
    () => aggregateByService(activeFilteredLeads),
    [activeFilteredLeads]
  );
  const funnelStages = useMemo(
    () => aggregatePipelineFunnel(dateFilteredLeads),
    [dateFilteredLeads]
  );
  const recentLeads = useMemo(
    () => getRecentLeads(allLeads, 5),
    [allLeads]
  );

  const clearSegmentFilters = () => {
    setStatusFilter(null);
    setSourceFilter(null);
    setServiceFilter(null);
  };

  const hasSegmentFilters =
    Boolean(statusFilter) || Boolean(sourceFilter) || Boolean(serviceFilter);

  const handleKpiClick = (cardId: "total" | "pipeline" | "won" | "winRate") => {
    if (cardId === "total") {
      clearSegmentFilters();
      setActiveSection("leads");
    } else if (cardId === "won") {
      setStatusFilter("Closed Won");
      setActiveSection("leads");
    } else {
      setActiveSection("pipeline");
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0B0B0D] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        totalLeads={allLeads.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          activeSection={activeSection}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          lastUpdated={data?.lastUpdated ?? null}
          isRefreshing={isRefreshing}
          isLoading={isLoading}
          isConnected={Boolean(data) && !error}
          hasError={Boolean(error)}
          sheetName={data?.sheetName ?? "Leads"}
          recentLeads={recentLeads}
          onRefresh={handleRefresh}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSelectLead={setSelectedLead}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Google Sheets sync error
                  </p>
                  <p className="text-xs text-rose-300/90">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500/30 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Retry
              </button>
            </div>
          )}

          {/* Active Cross-Filter Chips */}
          {hasSegmentFilters && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Active filters:
              </span>
              {statusFilter && (
                <button
                  type="button"
                  onClick={() => setStatusFilter(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-2.5 py-0.5 text-xs font-medium text-[#FFB347]"
                >
                  Status: {statusFilter}
                  <X className="h-3 w-3" />
                </button>
              )}
              {sourceFilter && (
                <button
                  type="button"
                  onClick={() => setSourceFilter(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-2.5 py-0.5 text-xs font-medium text-[#FFB347]"
                >
                  Source: {sourceFilter}
                  <X className="h-3 w-3" />
                </button>
              )}
              {serviceFilter && (
                <button
                  type="button"
                  onClick={() => setServiceFilter(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-2.5 py-0.5 text-xs font-medium text-[#FFB347]"
                >
                  Service: {serviceFilter}
                  <X className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearSegmentFilters}
                className="text-xs font-medium text-zinc-400 underline-offset-2 hover:text-white hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {isLoading && !data ? (
            <DarkSkeleton />
          ) : data && data.leads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#18181C] px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF7A1A]/12 text-[#FF7A1A]">
                <Inbox className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-white">
                No leads found in &ldquo;{data.sheetName}&rdquo;
              </h2>
              <p className="mt-1 max-w-md text-xs text-zinc-400">
                Your spreadsheet is connected, but no rows are present yet. Add
                leads to Google Sheets or run the optional seed script.
              </p>
            </div>
          ) : data ? (
            <div key={activeSection} className="animate-fade-in space-y-6">
              {activeSection === "overview" && (
                <>
                  <KpiCards
                    kpis={kpis}
                    comparison={comparison}
                    onCardClick={handleKpiClick}
                  />
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    <div className="xl:col-span-7">
                      <LeadGenerationChart series={leadGenerationSeries} />
                    </div>
                    <div className="xl:col-span-5">
                      <StatusDonutChart
                        data={byStatus}
                        activeStatus={statusFilter}
                        onSelectStatus={setStatusFilter}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    <div className="xl:col-span-6">
                      <SourcePerformanceChart
                        data={bySource}
                        activeSource={sourceFilter}
                        onSelectSource={setSourceFilter}
                      />
                    </div>
                    <div className="xl:col-span-6">
                      <PipelineFunnelChart
                        data={funnelStages}
                        activeStatus={statusFilter}
                        onSelectStatus={setStatusFilter}
                      />
                    </div>
                  </div>
                  <LeadsTable
                    leads={activeFilteredLeads}
                    title="Recent Leads"
                    subtitle="Latest 5 inquiries — switch to All Leads for full search & pagination"
                    compact
                    externalStatusFilter={statusFilter}
                    externalSourceFilter={sourceFilter}
                    externalServiceFilter={serviceFilter}
                    onSelectLead={setSelectedLead}
                  />
                </>
              )}

              {activeSection === "analytics" && (
                <>
                  <KpiCards
                    kpis={kpis}
                    comparison={comparison}
                    onCardClick={handleKpiClick}
                  />
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    <div className="xl:col-span-7">
                      <LeadGenerationChart series={leadGenerationSeries} />
                    </div>
                    <div className="xl:col-span-5">
                      <StatusDonutChart
                        data={byStatus}
                        activeStatus={statusFilter}
                        onSelectStatus={setStatusFilter}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <SourcePerformanceChart
                      data={bySource}
                      activeSource={sourceFilter}
                      onSelectSource={setSourceFilter}
                    />
                    <PopularServicesChart
                      data={byService}
                      activeService={serviceFilter}
                      onSelectService={setServiceFilter}
                    />
                  </div>
                  <PipelineFunnelChart
                    data={funnelStages}
                    activeStatus={statusFilter}
                    onSelectStatus={setStatusFilter}
                  />
                </>
              )}

              {activeSection === "leads" && (
                <LeadsTable
                  leads={activeFilteredLeads}
                  title="All Leads Directory"
                  subtitle="Search by client name, filter by status or source, sort by date or budget"
                  externalStatusFilter={statusFilter}
                  externalSourceFilter={sourceFilter}
                  externalServiceFilter={serviceFilter}
                  onStatusFilterChange={setStatusFilter}
                  onSourceFilterChange={setSourceFilter}
                  onClearAllFilters={clearSegmentFilters}
                  onSelectLead={setSelectedLead}
                />
              )}

              {activeSection === "pipeline" && (
                <>
                  <PipelineFunnelChart
                    data={funnelStages}
                    activeStatus={statusFilter}
                    onSelectStatus={setStatusFilter}
                  />
                  <PipelineBoard
                    leads={activeFilteredLeads}
                    onSelectLead={setSelectedLead}
                  />
                </>
              )}

              {activeSection === "reports" && (
                <ReportsView
                  leads={activeFilteredLeads}
                  kpis={kpis}
                  bySource={bySource}
                  byService={byService}
                />
              )}

              {activeSection === "settings" && (
                <SettingsView
                  sheetName={data.sheetName}
                  totalLeads={allLeads.length}
                  lastUpdated={data.lastUpdated}
                  autoRefresh={autoRefresh}
                  onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
                  onManualRefresh={handleRefresh}
                  isRefreshing={isRefreshing}
                />
              )}
            </div>
          ) : null}
        </main>
      </div>

      <LeadDetailDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </div>
  );
}
