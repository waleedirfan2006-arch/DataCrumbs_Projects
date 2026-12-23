"use client";

import type { Lead } from "@/types/lead";

interface PipelineBoardProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
}

const COLUMNS: { key: string; label: string; accent: string }[] = [
  { key: "New", label: "New", accent: "#FFB347" },
  { key: "In Contact", label: "In Contact", accent: "#FF7A1A" },
  { key: "Closed Won", label: "Closed Won", accent: "#10B981" },
  { key: "Lost", label: "Lost", accent: "#F43F5E" },
];

function fmtUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function PipelineBoard({ leads, onSelectLead }: PipelineBoardProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const items = leads.filter((l) => l.status === col.key);
        const totalBudget = items.reduce((s, l) => s + l.projectBudgetUsd, 0);

        return (
          <div
            key={col.key}
            className="flex flex-col rounded-2xl border border-white/[0.06] bg-[#141418] p-3.5"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: col.accent }}
                />
                <h3 className="text-xs font-semibold text-white">
                  {col.label}
                </h3>
                <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-300">
                  {items.length}
                </span>
              </div>
              <span className="text-xs font-semibold tabular-nums text-zinc-300">
                {fmtUsd(totalBudget)}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-600">
                No deals in stage
              </p>
            ) : (
              <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-0.5">
                {items.map((lead) => (
                  <button
                    key={lead.leadId}
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="w-full rounded-xl border border-white/[0.06] bg-[#18181C] p-3 text-left transition-all hover:-translate-y-0.5 hover:border-[#FF7A1A]/40 hover:shadow-[0_8px_24px_-10px_rgba(255,122,26,0.28)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-zinc-500">
                        {lead.leadId}
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#FFB347]">
                        {fmtUsd(lead.projectBudgetUsd)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-semibold text-white">
                      {lead.clientName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                      {lead.serviceRequested}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{lead.leadSource}</span>
                      <span className="tabular-nums">
                        {lead.createdDate || "—"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
