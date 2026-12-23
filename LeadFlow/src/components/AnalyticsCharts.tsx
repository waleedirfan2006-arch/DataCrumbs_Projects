"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  FunnelStageItem,
  LeadGenerationSeries,
  ServiceChartItem,
  SourceChartItem,
  StatusChartItem,
} from "@/types/lead";

const STATUS_COLORS: Record<string, string> = {
  New: "#FFB347",
  "In Contact": "#FF7A1A",
  "Closed Won": "#10B981",
  Lost: "#F43F5E",
};

const FALLBACK_COLORS = ["#94A3B8", "#FB923C", "#F59E0B", "#E11D48"];

function getStatusColor(status: string, index: number): string {
  return (
    STATUS_COLORS[status] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length]
  );
}

function fmtUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

const TOOLTIP_STYLE = {
  backgroundColor: "#141418",
  borderColor: "rgba(255, 122, 26, 0.35)",
  borderRadius: "12px",
  boxShadow: "0 12px 32px rgba(0, 0, 0, 0.55)",
  fontSize: "12px",
  color: "#F8FAFC",
  padding: "10px 12px",
};

export function LeadGenerationChart({
  series,
}: {
  series: LeadGenerationSeries;
}) {
  const { points, subtitle, granularity } = series;
  const totalCount = points.reduce((sum, p) => sum + p.count, 0);
  const totalBudget = points.reduce((sum, p) => sum + p.totalBudget, 0);

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">Lead Generation</h2>
          <p className="text-xs text-zinc-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium tabular-nums">
          <span className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 text-zinc-300">
            {totalCount} {totalCount === 1 ? "lead" : "leads"}
          </span>
          <span className="rounded-lg border border-[#FF7A1A]/25 bg-[#FF7A1A]/10 px-2.5 py-1 text-[#FFB347]">
            {fmtUsd(totalBudget)} budget
          </span>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] text-xs font-medium text-zinc-400">
          No leads match these filters
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={points}
              margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                interval={granularity === "day" && points.length > 10 ? 1 : 0}
              />
              <YAxis
                yAxisId="left"
                allowDecimals={false}
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: "Leads",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#71717A",
                  fontSize: 10,
                  offset: 12,
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: "#FFB347", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  Number(v) >= 1000
                    ? `$${(Number(v) / 1000).toFixed(Number(v) % 1000 === 0 ? 0 : 1)}k`
                    : `$${Number(v)}`
                }
                label={{
                  value: "Budget (USD)",
                  angle: 90,
                  position: "insideRight",
                  fill: "#FFB347",
                  fontSize: 10,
                  offset: 8,
                }}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={{
                  color: "#FFB347",
                  fontWeight: 600,
                  marginBottom: 4,
                }}
                labelFormatter={(_label, payload) => {
                  const item = payload?.[0]?.payload as
                    | { tooltipLabel?: string }
                    | undefined;
                  return item?.tooltipLabel ?? String(_label ?? "");
                }}
                formatter={(value, name) => {
                  if (name === "Lead Count") {
                    return [`${value ?? 0} leads`, "Lead Count"];
                  }
                  return [fmtUsd(Number(value ?? 0)), "Total Budget"];
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={28}
                wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }}
                formatter={(value) => (
                  <span className="text-zinc-300">{value}</span>
                )}
              />
              <Bar
                yAxisId="left"
                dataKey="count"
                name="Lead Count"
                fill="#FF7A1A"
                fillOpacity={0.85}
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="totalBudget"
                name="Total Budget"
                stroke="#FFB347"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#FFB347", stroke: "#0B0B0D", strokeWidth: 1.5 }}
                activeDot={{ r: 5.5, fill: "#FFB347", stroke: "#FFFFFF", strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function StatusDonutChart({
  data,
  activeStatus,
  onSelectStatus,
}: {
  data: StatusChartItem[];
  activeStatus: string | null;
  onSelectStatus: (status: string | null) => void;
}) {
  const totalLeads = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Lead Status Distribution
          </h2>
          <p className="text-xs text-zinc-400">
            Click a segment or legend item to filter
          </p>
        </div>
        {activeStatus && (
          <button
            type="button"
            onClick={() => onSelectStatus(null)}
            className="rounded-lg border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-2 py-0.5 text-[11px] font-medium text-[#FFB347] hover:bg-[#FF7A1A]/20"
          >
            Clear: {activeStatus}
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
          No status data available
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="relative h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="#18181C"
                  strokeWidth={2}
                  onClick={(_entry, index) => {
                    const clicked = data[index]?.status;
                    if (clicked) {
                      onSelectStatus(activeStatus === clicked ? null : clicked);
                    }
                  }}
                >
                  {data.map((entry, index) => {
                    const isDimmed =
                      activeStatus !== null && activeStatus !== entry.status;
                    return (
                      <Cell
                        key={entry.status}
                        fill={getStatusColor(entry.status, index)}
                        fillOpacity={isDimmed ? 0.25 : 1}
                        className="cursor-pointer transition-opacity outline-none"
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [`${value ?? 0} leads`, String(name)]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tabular-nums text-white">
                {totalLeads}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Leads
              </span>
            </div>
          </div>

          <ul className="space-y-2">
            {data.map((item, idx) => {
              const color = getStatusColor(item.status, idx);
              const isSelected = activeStatus === item.status;
              return (
                <li key={item.status}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectStatus(isSelected ? null : item.status)
                    }
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                      isSelected
                        ? "border-[#FF7A1A]/50 bg-[#FF7A1A]/10"
                        : "border-white/[0.05] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate text-xs font-medium text-zinc-200">
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold tabular-nums text-white">
                        {item.count}
                      </span>
                      <span className="w-11 text-right text-[11px] tabular-nums text-zinc-400">
                        {item.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function SourcePerformanceChart({
  data,
  activeSource,
  onSelectSource,
}: {
  data: SourceChartItem[];
  activeSource: string | null;
  onSelectSource: (source: string | null) => void;
}) {
  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Lead Source Performance
          </h2>
          <p className="text-xs text-zinc-400">
            Total budget &amp; lead count by channel (click to filter)
          </p>
        </div>
        {activeSource && (
          <button
            type="button"
            onClick={() => onSelectSource(null)}
            className="rounded-lg border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-2 py-0.5 text-[11px] font-medium text-[#FFB347] hover:bg-[#FF7A1A]/20"
          >
            Clear: {activeSource}
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-60 items-center justify-center text-xs text-zinc-500">
          No source data available
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis
                type="number"
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
              />
              <YAxis
                type="category"
                dataKey="source"
                width={80}
                tick={{ fill: "#E4E4E7", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, item) => {
                  const cnt = item?.payload?.count ?? 0;
                  return [`${fmtUsd(Number(value ?? 0))} (${cnt} leads)`, "Budget"];
                }}
              />
              <Bar
                dataKey="totalBudget"
                radius={[0, 8, 8, 0]}
                maxBarSize={28}
                onClick={(_entry, index) => {
                  const clicked = data[index]?.source;
                  if (clicked) {
                    onSelectSource(activeSource === clicked ? null : clicked);
                  }
                }}
              >
                {data.map((entry, idx) => {
                  const isDimmed =
                    activeSource !== null && activeSource !== entry.source;
                  return (
                    <Cell
                      key={entry.source}
                      fill={idx === 0 ? "#FF7A1A" : idx === 1 ? "#FFB347" : "#D97706"}
                      fillOpacity={isDimmed ? 0.25 : 0.95}
                      className="cursor-pointer"
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function PipelineFunnelChart({
  data,
  activeStatus,
  onSelectStatus,
}: {
  data: FunnelStageItem[];
  activeStatus: string | null;
  onSelectStatus: (status: string | null) => void;
}) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Sales Pipeline Funnel
          </h2>
          <p className="text-xs text-zinc-400">
            Stage progression with counts &amp; budget values
          </p>
        </div>
        <span className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-zinc-300">
          Interactive
        </span>
      </div>

      <div className="space-y-3">
        {data.map((stage) => {
          const widthPct = Math.max((stage.count / maxCount) * 100, stage.count > 0 ? 12 : 0);
          const color =
            stage.statusKey === null
              ? "#52525B"
              : (STATUS_COLORS[stage.statusKey] ?? "#FF7A1A");
          const isSelected =
            stage.statusKey !== null && activeStatus === stage.statusKey;

          return (
            <button
              key={stage.stage}
              type="button"
              onClick={() => {
                if (stage.statusKey === null) {
                  onSelectStatus(null);
                } else {
                  onSelectStatus(isSelected ? null : stage.statusKey);
                }
              }}
              className={`block w-full rounded-xl border p-2.5 text-left transition-all ${
                isSelected
                  ? "border-[#FF7A1A]/50 bg-[#FF7A1A]/10"
                  : "border-white/[0.04] bg-white/[0.015] hover:border-white/15 hover:bg-white/[0.04]"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-200">
                  {stage.stage}
                </span>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-zinc-400">
                    {stage.count} ({stage.percentage.toFixed(1)}%)
                  </span>
                  <span className="font-semibold text-white">
                    {fmtUsd(stage.totalBudget)}
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PopularServicesChart({
  data,
  activeService,
  onSelectService,
}: {
  data: ServiceChartItem[];
  activeService: string | null;
  onSelectService: (service: string | null) => void;
}) {
  const topServices = data.slice(0, 8);

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Popular Services
          </h2>
          <p className="text-xs text-zinc-400">
            Top requested services by count &amp; budget total
          </p>
        </div>
        {activeService && (
          <button
            type="button"
            onClick={() => onSelectService(null)}
            className="rounded-lg border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-2 py-0.5 text-[11px] font-medium text-[#FFB347] hover:bg-[#FF7A1A]/20"
          >
            Clear: {activeService}
          </button>
        )}
      </div>

      {topServices.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
          No service data available
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topServices}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="service"
                width={132}
                tick={{ fill: "#E4E4E7", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, item) => {
                  const budget = Number(item?.payload?.totalBudget ?? 0);
                  return [`${value ?? 0} leads • ${fmtUsd(budget)}`, "Demand"];
                }}
              />
              <Bar
                dataKey="count"
                radius={[0, 8, 8, 0]}
                maxBarSize={24}
                onClick={(_entry, index) => {
                  const clicked = topServices[index]?.service;
                  if (clicked) {
                    onSelectService(activeService === clicked ? null : clicked);
                  }
                }}
              >
                {topServices.map((entry, idx) => {
                  const isDimmed =
                    activeService !== null && activeService !== entry.service;
                  return (
                    <Cell
                      key={entry.service}
                      fill={idx % 2 === 0 ? "#FF7A1A" : "#FFB347"}
                      fillOpacity={isDimmed ? 0.25 : 0.92}
                      className="cursor-pointer"
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
