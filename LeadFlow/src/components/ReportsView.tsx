"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import type {
  DashboardKPIs,
  Lead,
  ServiceChartItem,
  SourceChartItem,
} from "@/types/lead";

interface ReportsViewProps {
  leads: Lead[];
  kpis: DashboardKPIs;
  bySource: SourceChartItem[];
  byService: ServiceChartItem[];
}

function fmtUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function exportLeadsCsv(leads: Lead[]) {
  const headers = [
    "Lead_ID",
    "Client_Name",
    "Service_Requested",
    "Project_Budget_USD",
    "Lead_Source",
    "Status",
    "Created_Date",
  ];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = leads.map((l) =>
    [
      l.leadId,
      l.clientName,
      l.serviceRequested,
      l.projectBudgetUsd,
      l.leadSource,
      l.status,
      l.createdDate,
    ]
      .map(escapeCsv)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `leadflow-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsView({
  leads,
  kpis,
  bySource,
  byService,
}: ReportsViewProps) {
  const totalBudget = leads.reduce((sum, l) => sum + l.projectBudgetUsd, 0);
  const avgDeal = leads.length > 0 ? totalBudget / leads.length : 0;

  return (
    <div className="space-y-6">
      {/* Export Header Card */}
      <div className="card-surface flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FF7A1A]/25 bg-[#FF7A1A]/10 text-[#FF7A1A]">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Export Filtered Report
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Download the {leads.length} currently visible leads as a clean CSV
              file for spreadsheets or executive presentations.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => exportLeadsCsv(leads)}
          disabled={leads.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F97316] px-4 py-2.5 text-xs font-semibold text-black shadow-[0_0_20px_-6px_rgba(255,122,26,0.65)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Download CSV ({leads.length})
        </button>
      </div>

      {/* Summary Snapshot */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-surface rounded-2xl p-5">
          <p className="text-xs font-medium text-zinc-400">Total Deal Volume</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">
            {fmtUsd(totalBudget)}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-5">
          <p className="text-xs font-medium text-zinc-400">Average Deal Size</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#FFB347]">
            {fmtUsd(avgDeal)}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-5">
          <p className="text-xs font-medium text-zinc-400">Conversion Rate</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-400">
            {kpis.winRate.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface overflow-hidden rounded-2xl">
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h3 className="text-sm font-semibold text-white">
              Performance by Lead Source
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] bg-[#131317] text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3 text-right">Leads</th>
                  <th className="px-5 py-3 text-right">Total Budget</th>
                  <th className="px-5 py-3 text-right">Avg Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {bySource.map((row) => (
                  <tr key={row.source} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-medium text-white">
                      {row.source}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-zinc-300">
                      {row.count}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-[#FFB347]">
                      {fmtUsd(row.totalBudget)}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-zinc-400">
                      {fmtUsd(row.count > 0 ? row.totalBudget / row.count : 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-surface overflow-hidden rounded-2xl">
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h3 className="text-sm font-semibold text-white">
              Demand by Service Requested
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] bg-[#131317] text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3 text-right">Leads</th>
                  <th className="px-5 py-3 text-right">Total Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {byService.map((row) => (
                  <tr key={row.service} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-medium text-white">
                      {row.service}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-zinc-300">
                      {row.count}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-[#FFB347]">
                      {fmtUsd(row.totalBudget)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
