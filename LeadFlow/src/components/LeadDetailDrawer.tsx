"use client";

import { useEffect } from "react";
import {
  Briefcase,
  Calendar,
  DollarSign,
  Globe,
  Hash,
  User,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import type { Lead } from "@/types/lead";

interface LeadDetailDrawerProps {
  lead: Lead | null;
  onClose: () => void;
}

function fmtUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function LeadDetailDrawer({ lead, onClose }: LeadDetailDrawerProps) {
  useEffect(() => {
    if (!lead) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lead, onClose]);

  if (!lead) return null;

  const details = [
    { label: "Lead ID", value: lead.leadId, icon: Hash, mono: true },
    { label: "Client Name", value: lead.clientName, icon: User },
    { label: "Service Requested", value: lead.serviceRequested, icon: Briefcase },
    {
      label: "Project Budget",
      value: fmtUsd(lead.projectBudgetUsd),
      icon: DollarSign,
      highlight: true,
    },
    { label: "Lead Source", value: lead.leadSource, icon: Globe },
    { label: "Created Date", value: lead.createdDate || "—", icon: Calendar },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Lead details for ${lead.clientName}`}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#141418] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-zinc-300">
                {lead.leadId}
              </span>
              <StatusBadge status={lead.status} />
            </div>
            <h2 className="text-xl font-bold text-white">{lead.clientName}</h2>
            <p className="text-xs text-zinc-400">{lead.serviceRequested}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-zinc-400 transition-colors hover:border-[#FF7A1A]/40 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Highlight Budget Card */}
          <div className="rounded-2xl border border-[#FF7A1A]/25 bg-gradient-to-br from-[#FF7A1A]/15 to-[#18181C] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFB347]">
              Estimated Deal Value
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-white">
              {fmtUsd(lead.projectBudgetUsd)}
            </p>
            <p className="mt-2 text-xs text-zinc-300">
              Acquired via <strong className="text-white">{lead.leadSource}</strong>
            </p>
          </div>

          {/* Field List */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Record Details
            </p>
            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[#18181C]">
              {details.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div className="flex items-center gap-2.5 text-xs text-zinc-400">
                      <Icon className="h-4 w-4 text-[#FF7A1A]/80" />
                      <span>{item.label}</span>
                    </div>
                    <span
                      className={`text-right text-sm font-medium ${
                        item.mono
                          ? "font-mono text-xs text-zinc-300"
                          : item.highlight
                            ? "font-bold tabular-nums text-[#FFB347]"
                            : "text-white"
                      }`}
                    >
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500">
            This record is synced read-only from your Google Sheets{" "}
            <strong className="text-zinc-300">Leads</strong> worksheet. To edit
            its status or budget, update the spreadsheet and LeadFlow will sync
            automatically within 30 seconds.
          </p>
        </div>

        <div className="border-t border-white/[0.07] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-white/[0.09] bg-white/[0.04] py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#FF7A1A]/40 hover:bg-[#FF7A1A]/10"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
