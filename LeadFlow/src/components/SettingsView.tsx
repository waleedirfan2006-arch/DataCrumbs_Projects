"use client";

import { CheckCircle2, Database, RefreshCw, ShieldCheck } from "lucide-react";

interface SettingsViewProps {
  sheetName: string;
  totalLeads: number;
  lastUpdated: string | null;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  onManualRefresh: () => void;
  isRefreshing: boolean;
}

export function SettingsView({
  sheetName,
  totalLeads,
  lastUpdated,
  autoRefresh,
  onToggleAutoRefresh,
  onManualRefresh,
  isRefreshing,
}: SettingsViewProps) {
  return (
    <div className="max-w-3xl space-y-6">
      {/* Live Connection Status */}
      <div className="card-surface rounded-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
            <Database className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">
                Google Sheets Connection
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                Active
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Authenticated server-side using your service account JSON via{" "}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
                GOOGLE_APPLICATION_CREDENTIALS
              </code>
              .
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.05] bg-[#141418] p-3.5">
            <dt className="text-[11px] text-zinc-500">Worksheet Tab</dt>
            <dd className="mt-1 text-sm font-semibold text-white">{sheetName}</dd>
          </div>
          <div className="rounded-xl border border-white/[0.05] bg-[#141418] p-3.5">
            <dt className="text-[11px] text-zinc-500">Synced Records</dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums text-[#FFB347]">
              {totalLeads}
            </dd>
          </div>
          <div className="rounded-xl border border-white/[0.05] bg-[#141418] p-3.5">
            <dt className="text-[11px] text-zinc-500">Last Sync</dt>
            <dd className="mt-1 text-sm font-semibold text-white">
              {lastUpdated
                ? new Date(lastUpdated).toLocaleTimeString("en-US")
                : "Pending"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Sync Controls */}
      <div className="card-surface rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Synchronization Preferences
        </h2>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#141418] p-4">
          <div>
            <p className="text-sm font-medium text-white">
              Automatic 30-Second Polling
            </p>
            <p className="text-xs text-zinc-400">
              Refresh KPIs, charts, and lead records automatically in the background.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoRefresh}
            onClick={onToggleAutoRefresh}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              autoRefresh ? "bg-[#FF7A1A]" : "bg-zinc-700"
            }`}
          >
            <span
              className={`block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                autoRefresh ? "translate-x-5.5" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onManualRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-[#FF7A1A]/35 bg-[#FF7A1A]/10 px-4 py-2 text-xs font-semibold text-[#FFB347] transition-colors hover:bg-[#FF7A1A]/20 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          {isRefreshing ? "Syncing now..." : "Trigger Manual Sync"}
        </button>
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-[#141418] p-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB347]" />
        <div className="space-y-1">
          <p className="text-xs font-semibold text-white">
            Security &amp; Read-Only Guarantee
          </p>
          <p className="text-xs leading-relaxed text-zinc-400">
            No private keys, spreadsheet IDs, or service account credentials are
            ever sent to the browser or exposed in client-side code. All API calls
            execute exclusively on the server via{" "}
            <code className="font-mono text-zinc-300">/api/leads</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
