import { cn, STATUS_COLOR, titleCase } from "@/lib/utils";

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        STATUS_COLOR[status] ?? "bg-slate-100 text-slate-700"
      )}
    >
      {label ?? titleCase(status)}
    </span>
  );
}
