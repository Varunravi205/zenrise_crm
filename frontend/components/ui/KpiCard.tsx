import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  accent?: "primary" | "success" | "danger" | "warning";
}

const ACCENT_CLASSES: Record<string, string> = {
  primary: "bg-primary-50 text-primary-600",
  success: "bg-green-50 text-success",
  danger: "bg-red-50 text-danger",
  warning: "bg-amber-50 text-warning",
};

export function KpiCard({ label, value, icon: Icon, accent = "primary" }: KpiCardProps) {
  return (
    <div className="card flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-navy">{value}</p>
      </div>
      {Icon && (
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", ACCENT_CLASSES[accent])}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
