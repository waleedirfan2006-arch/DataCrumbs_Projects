"use client";

import Image from "next/image";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { NavSection } from "@/types/lead";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalLeads: number;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: "leads";
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "leads", label: "All Leads", icon: Users, badgeKey: "leads" },
  { id: "pipeline", label: "Pipeline", icon: GitBranch },
  { id: "reports", label: "Reports", icon: FileSpreadsheet },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  totalLeads,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/[0.06] bg-[#111114] transition-all duration-300 ease-out lg:sticky lg:top-0 lg:z-30 lg:h-screen ${
          collapsed ? "lg:w-[76px]" : "lg:w-64"
        } ${
          mobileOpen
            ? "w-64 translate-x-0"
            : "w-64 -translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Row */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] px-4">
          <button
            type="button"
            onClick={() => handleSelect("overview")}
            className="flex items-center gap-3 overflow-hidden text-left focus:outline-none"
          >
            <Image
              src="/leadflow-logo.svg"
              alt="LeadFlow logo"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl shadow-[0_0_20px_-6px_rgba(255,122,26,0.45)]"
            />
            {!collapsed && (
              <div className="min-w-0 truncate lg:block">
                <p className="text-base font-bold tracking-tight text-white">
                  Lead<span className="text-[#FF7A1A]">Flow</span>
                </p>
                <p className="text-[11px] font-medium text-zinc-500">
                  Agency CRM Suite
                </p>
              </div>
            )}
          </button>

          {/* Mobile Close */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {!collapsed && (
            <p className="mb-2.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              Workspace
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-[#FF7A1A]/12 text-white shadow-[inset_0_0_0_1px_rgba(255,122,26,0.28)]"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                } ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#FF7A1A] shadow-[0_0_10px_#FF7A1A]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? "text-[#FF7A1A]"
                      : "text-zinc-500 group-hover:text-zinc-200"
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate text-left">
                      {item.label}
                    </span>
                    {item.badgeKey === "leads" && totalLeads > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isActive
                            ? "bg-[#FF7A1A]/20 text-[#FFB347]"
                            : "bg-white/[0.06] text-zinc-400"
                        }`}
                      >
                        {totalLeads}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Collapse Toggle (Desktop) */}
        <div className="hidden border-t border-white/[0.06] p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-[#FF7A1A]/30 hover:bg-white/[0.04] hover:text-white"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
