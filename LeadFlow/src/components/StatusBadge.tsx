interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  New: {
    bg: "bg-[#FFB347]/10 border-[#FFB347]/30",
    text: "text-[#FFB347]",
    dot: "bg-[#FFB347]",
  },
  "In Contact": {
    bg: "bg-[#FF7A1A]/12 border-[#FF7A1A]/35",
    text: "text-[#FF8C38]",
    dot: "bg-[#FF7A1A]",
  },
  "Closed Won": {
    bg: "bg-emerald-500/12 border-emerald-500/30",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
  },
  Lost: {
    bg: "bg-rose-500/12 border-rose-500/30",
    text: "text-rose-400",
    dot: "bg-rose-400",
  },
};

const DEFAULT_STYLE = {
  bg: "bg-white/5 border-white/15",
  text: "text-zinc-300",
  dot: "bg-zinc-400",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? DEFAULT_STYLE;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}
