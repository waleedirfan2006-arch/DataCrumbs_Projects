"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  DollarSign,
  TrendingUp,
  Users,
} from "lucide-react";
import type { DashboardKPIs, KpiComparison } from "@/types/lead";

interface KpiCardsProps {
  kpis: DashboardKPIs;
  comparison?: KpiComparison;
  onCardClick?: (cardId: "total" | "pipeline" | "won" | "winRate") => void;
}

function useAnimatedNumber(target: number, duration = 650): number {
  const [display, setDisplay] = useState(0);
  const previousRef = useRef(0);

  useEffect(() => {
    const startValue = previousRef.current;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = startValue + (target - startValue) * eased;
      setDisplay(nextValue);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        previousRef.current = target;
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [target, duration]);

  return display;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function DeltaPill({
  value,
  suffix = "%",
}: {
  value: number | null | undefined;
  suffix?: string;
}) {
  if (value === null || value === undefined) return null;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        positive
          ? "bg-emerald-500/12 text-emerald-400"
          : "bg-rose-500/12 text-rose-400"
      }`}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {positive ? "+" : ""}
      {value.toFixed(1)}
      {suffix}
    </span>
  );
}

export function KpiCards({ kpis, comparison, onCardClick }: KpiCardsProps) {
  const animTotal = useAnimatedNumber(kpis.totalLeads);
  const animPipeline = useAnimatedNumber(kpis.pipelineValue);
  const animWon = useAnimatedNumber(kpis.closedWonValue);
  const animWinRate = useAnimatedNumber(kpis.winRate);

  const cards = [
    {
      id: "total" as const,
      title: "Total Leads",
      value: Math.round(animTotal).toLocaleString("en-US"),
      subtitle: `${kpis.pipelineCount} active in pipeline`,
      delta: comparison?.totalLeadsDelta,
      suffix: "%",
      icon: Users,
    },
    {
      id: "pipeline" as const,
      title: "Pipeline Value",
      value: formatCurrency(animPipeline),
      subtitle: "New & In Contact leads",
      delta: comparison?.pipelineValueDelta,
      suffix: "%",
      icon: Briefcase,
    },
    {
      id: "won" as const,
      title: "Closed Won Value",
      value: formatCurrency(animWon),
      subtitle: `${kpis.closedWonCount} won ${kpis.closedWonCount === 1 ? "deal" : "deals"}`,
      delta: comparison?.closedWonValueDelta,
      suffix: "%",
      icon: DollarSign,
    },
    {
      id: "winRate" as const,
      title: "Win Rate",
      value: `${animWinRate.toFixed(1)}%`,
      subtitle: `${kpis.closedWonCount} won / ${kpis.closedWonCount + kpis.lostCount} decided`,
      delta: comparison?.winRateDelta,
      suffix: " pts",
      icon: TrendingUp,
    },
  ];

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onCardClick?.(card.id)}
            className="card-surface card-surface-hover group relative overflow-hidden rounded-2xl p-5 text-left hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#FF7A1A]/40"
          >
            {/* Subtle top accent sheen */}
            <div
              className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#FF7A1A]/[0.07] blur-2xl transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {card.title}
                </p>
                <p className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
                  {card.value}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FF7A1A]/25 bg-[#FF7A1A]/10 text-[#FF7A1A] shadow-[0_0_20px_-6px_rgba(255,122,26,0.45)] transition-transform group-hover:scale-105">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500">
                {card.subtitle}
              </p>
              <DeltaPill value={card.delta} suffix={card.suffix} />
            </div>
          </button>
        );
      })}
    </section>
  );
}
