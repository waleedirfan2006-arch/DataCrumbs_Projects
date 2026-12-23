"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  Clock,
  Menu,
  RefreshCw,
} from "lucide-react";
import type { DateRangeKey, Lead, NavSection } from "@/types/lead";

interface DashboardHeaderProps {
  activeSection: NavSection;
  dateRange: DateRangeKey;
  onDateRangeChange: (range: DateRangeKey) => void;
  lastUpdated: string | null;
  isRefreshing: boolean;
  isLoading: boolean;
  isConnected: boolean;
  hasError: boolean;
  sheetName: string;
  recentLeads: Lead[];
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
  onSelectLead: (lead: Lead) => void;
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: "Welcome back",
    subtitle: "Agency Dashboard • Live revenue & lead intelligence",
  },
  analytics: {
    title: "Analytics Studio",
    subtitle: "Agency Dashboard • Deep-dive trends, sources & service mix",
  },
  leads: {
    title: "All Leads",
    subtitle: "Agency Dashboard • Search, filter, sort & manage every inquiry",
  },
  pipeline: {
    title: "Sales Pipeline",
    subtitle: "Agency Dashboard • Funnel progression & stage boards",
  },
  reports: {
    title: "Executive Reports",
    subtitle: "Agency Dashboard • Source/service breakdowns & CSV export",
  },
  settings: {
    title: "Settings & Sync",
    subtitle: "Agency Dashboard • Google Sheets connection & polling controls",
  },
};

const DATE_RANGES: { id: DateRangeKey; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "6m", label: "6M" },
  { id: "1y", label: "1Y" },
];

function formatSyncTime(isoString: string | null): string {
  if (!isoString) return "Pending";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatCurrentDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DashboardHeader({
  activeSection,
  dateRange,
  onDateRangeChange,
  lastUpdated,
  isRefreshing,
  isLoading,
  isConnected,
  hasError,
  sheetName,
  recentLeads,
  onRefresh,
  onOpenMobileMenu,
  onSelectLead,
}: DashboardHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState<string>("");

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setCurrentDate(formatCurrentDate());
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const meta = SECTION_TITLES[activeSection];
  const notificationCount = recentLeads.slice(0, 3).length;

  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#0B0B0D]/85 backdrop-blur-md">
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Top Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="rounded-xl border border-white/[0.08] bg-[#18181C] p-2 text-zinc-300 transition-colors hover:border-[#FF7A1A]/40 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                  {meta.title}
                </h1>
                {/* Google Sheets Connection Status Pill */}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    hasError
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                      : isConnected
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-[#FFB347]/30 bg-[#FFB347]/10 text-[#FFB347]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      hasError
                        ? "bg-rose-400"
                        : isConnected
                          ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                          : "bg-[#FFB347] animate-pulse"
                    }`}
                  />
                  {hasError
                    ? "Sync Issue"
                    : isConnected
                      ? `Sheets Live • ${sheetName}`
                      : "Connecting..."}
                </span>
              </div>
              <p className="text-xs text-zinc-400">{meta.subtitle}</p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Current Date */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-white/[0.06] bg-[#18181C] px-3 py-1.5 text-xs text-zinc-300 md:flex">
              <Calendar className="h-3.5 w-3.5 text-[#FFB347]" aria-hidden="true" />
              <span>{currentDate || "Today"}</span>
            </div>

            {/* Last Synced */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-white/[0.06] bg-[#18181C] px-3 py-1.5 text-xs text-zinc-400 xl:flex">
              <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>
                Synced{" "}
                <strong className="font-semibold text-zinc-200">
                  {formatSyncTime(lastUpdated)}
                </strong>
              </span>
            </div>

            {/* Notification Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Recent lead notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-[#18181C] text-zinc-300 transition-colors hover:border-[#FF7A1A]/40 hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && !hasError && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF7A1A] shadow-[0_0_8px_#FF7A1A]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-white/[0.09] bg-[#18181C] p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] pb-2">
                      <span className="text-xs font-semibold text-white">
                        Latest Activity
                      </span>
                      <span className="rounded-md bg-[#FF7A1A]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FFB347]">
                        {recentLeads.slice(0, 3).length} recent
                      </span>
                    </div>
                    {recentLeads.length === 0 ? (
                      <p className="py-4 text-center text-xs text-zinc-500">
                        No recent lead alerts.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {recentLeads.slice(0, 3).map((lead) => (
                          <li key={lead.leadId}>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLead(lead);
                                setNotifOpen(false);
                              }}
                              className="flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.05]"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-white">
                                  {lead.clientName}
                                </p>
                                <p className="truncate text-[11px] text-zinc-400">
                                  {lead.serviceRequested}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-semibold text-[#FFB347]">
                                ${lead.projectBudgetUsd.toLocaleString("en-US")}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || isLoading}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F97316] px-3.5 text-xs font-semibold text-black shadow-[0_0_20px_-6px_rgba(255,122,26,0.65)] transition-all hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#FF7A1A]/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isRefreshing ? "Syncing..." : "Refresh"}
              </span>
            </button>
          </div>
        </div>

        {/* Date Range Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Date range filter"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.06] bg-[#141418] p-1"
          >
            {DATE_RANGES.map((item) => {
              const active = dateRange === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDateRangeChange(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? "bg-[#FF7A1A] text-black shadow-xs"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-zinc-500 xl:hidden">
            Last synced:{" "}
            <span className="font-medium text-zinc-300">
              {formatSyncTime(lastUpdated)}
            </span>
          </p>
        </div>
      </div>
    </header>
  );
}
