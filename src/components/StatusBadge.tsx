import { STATUS_COLORS, STATUS_LABELS } from "@/lib/totals";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        STATUS_COLORS[status] ?? "bg-slate-100 text-slate-700 border-slate-300"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
