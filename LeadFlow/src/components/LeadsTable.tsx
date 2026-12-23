"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import type { Lead } from "@/types/lead";

interface LeadsTableProps {
  leads: Lead[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
  externalStatusFilter?: string | null;
  externalSourceFilter?: string | null;
  externalServiceFilter?: string | null;
  onStatusFilterChange?: (status: string | null) => void;
  onSourceFilterChange?: (source: string | null) => void;
  onClearAllFilters?: () => void;
  onSelectLead: (lead: Lead) => void;
}

type SortField = "createdDate" | "projectBudgetUsd";
type SortDirection = "asc" | "desc";

function fmtUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function SortIcon({
  field,
  sortField,
  sortDirection,
}: {
  field: SortField;
  sortField: SortField;
  sortDirection: SortDirection;
}) {
  if (sortField !== field) {
    return <ArrowUpDown className="h-3.5 w-3.5 text-zinc-600" />;
  }
  return sortDirection === "asc" ? (
    <ArrowUp className="h-3.5 w-3.5 text-[#FF7A1A]" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-[#FF7A1A]" />
  );
}

export function LeadsTable({
  leads,
  title = "Lead Management",
  subtitle = "Click any lead row to inspect full details",
  compact = false,
  externalStatusFilter = null,
  externalSourceFilter = null,
  externalServiceFilter = null,
  onStatusFilterChange,
  onSourceFilterChange,
  onClearAllFilters,
  onSelectLead,
}: LeadsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [localStatus, setLocalStatus] = useState<string>("all");
  const [localSource, setLocalSource] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("createdDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(compact ? 5 : 10);

  const effectiveStatus = externalStatusFilter ?? (localStatus === "all" ? null : localStatus);
  const effectiveSource = externalSourceFilter ?? (localSource === "all" ? null : localSource);

  const uniqueStatuses = useMemo(
    () => Array.from(new Set(leads.map((l) => l.status))).sort(),
    [leads]
  );

  const uniqueSources = useMemo(
    () => Array.from(new Set(leads.map((l) => l.leadSource))).sort(),
    [leads]
  );

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = leads.filter((lead) => {
      if (effectiveStatus && lead.status !== effectiveStatus) return false;
      if (effectiveSource && lead.leadSource !== effectiveSource) return false;
      if (externalServiceFilter && lead.serviceRequested !== externalServiceFilter) {
        return false;
      }
      if (query) {
        const matchClient = lead.clientName.toLowerCase().includes(query);
        const matchId = lead.leadId.toLowerCase().includes(query);
        const matchService = lead.serviceRequested.toLowerCase().includes(query);
        if (!matchClient && !matchId && !matchService) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortField === "projectBudgetUsd") {
        cmp = a.projectBudgetUsd - b.projectBudgetUsd;
      } else {
        const tsA = Date.parse(a.createdDate || "") || 0;
        const tsB = Date.parse(b.createdDate || "") || 0;
        cmp = tsA - tsB;
        if (cmp === 0) cmp = a.leadId.localeCompare(b.leadId);
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });

    return filtered;
  }, [
    leads,
    searchQuery,
    effectiveStatus,
    effectiveSource,
    externalServiceFilter,
    sortField,
    sortDirection,
  ]);

  const totalPages = Math.max(Math.ceil(filteredAndSorted.length / pageSize), 1);
  const safePage = Math.min(page, totalPages);
  const paginatedRows = compact
    ? filteredAndSorted.slice(0, 5)
    : filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
    setPage(1);
  };

  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    Boolean(effectiveStatus) ||
    Boolean(effectiveSource) ||
    Boolean(externalServiceFilter);

  const resetFilters = () => {
    setSearchQuery("");
    setLocalStatus("all");
    setLocalSource("all");
    setPage(1);
    onClearAllFilters?.();
  };

  return (
    <section className="card-surface overflow-hidden rounded-2xl">
      {/* Header & Toolbar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">{title}</h2>
            <p className="text-xs text-zinc-400">{subtitle}</p>
          </div>
          <span className="rounded-lg border border-[#FF7A1A]/25 bg-[#FF7A1A]/10 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#FFB347]">
            {filteredAndSorted.length}{" "}
            {filteredAndSorted.length === 1 ? "record" : "records"}
          </span>
        </div>

        {!compact && (
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by client name, ID, or service..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#111114] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#FF7A1A]/50 focus:outline-none focus:ring-1 focus:ring-[#FF7A1A]/40"
              />
            </div>

            {/* Selects */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={effectiveStatus ?? "all"}
                onChange={(e) => {
                  const val = e.target.value;
                  if (onStatusFilterChange) {
                    onStatusFilterChange(val === "all" ? null : val);
                  } else {
                    setLocalStatus(val);
                  }
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-2 text-xs text-zinc-200 focus:border-[#FF7A1A]/50 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {uniqueStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={effectiveSource ?? "all"}
                onChange={(e) => {
                  const val = e.target.value;
                  if (onSourceFilterChange) {
                    onSourceFilterChange(val === "all" ? null : val);
                  } else {
                    setLocalSource(val);
                  }
                  setPage(1);
                }}
                aria-label="Filter by source"
                className="rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-2 text-xs text-zinc-200 focus:border-[#FF7A1A]/50 focus:outline-none"
              >
                <option value="all">All Sources</option>
                {uniqueSources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FF7A1A]/35 bg-[#FF7A1A]/10 px-2.5 py-2 text-xs font-medium text-[#FFB347] hover:bg-[#FF7A1A]/20"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Table Body */}
      {paginatedRows.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-sm font-medium text-zinc-300">
            No matching leads found
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Try adjusting your search query or clearing active filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#131317] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-3">Lead ID</th>
                <th className="px-5 py-3">Client Name</th>
                <th className="px-5 py-3">Service Requested</th>
                <th className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("projectBudgetUsd")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-white"
                  >
                    Budget (USD)
                    <SortIcon
                      field="projectBudgetUsd"
                      sortField={sortField}
                      sortDirection={sortDirection}
                    />
                  </button>
                </th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("createdDate")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Created Date
                    <SortIcon
                      field="createdDate"
                      sortField={sortField}
                      sortDirection={sortDirection}
                    />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {paginatedRows.map((lead) => (
                <tr
                  key={lead.leadId}
                  onClick={() => onSelectLead(lead)}
                  className="cursor-pointer transition-colors hover:bg-[#FF7A1A]/[0.06]"
                >
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-zinc-400">
                    {lead.leadId}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-white">
                    {lead.clientName}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-300">
                    {lead.serviceRequested}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums text-[#FFB347]">
                    {fmtUsd(lead.projectBudgetUsd)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-zinc-300">
                    {lead.leadSource}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <StatusBadge status={lead.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs tabular-nums text-zinc-400">
                    {lead.createdDate || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {!compact && filteredAndSorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.08] bg-[#111114] px-2 py-1 text-xs text-zinc-200 focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span className="hidden sm:inline text-zinc-500">
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{" "}
              {filteredAndSorted.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-[#FF7A1A]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-medium tabular-nums text-zinc-200">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-[#FF7A1A]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
