"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calendar,
  FileText,
  Home,
  Settings,
  Sun,
  TrendingUp,
  User,
  Users,
  CalendarCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/customers", label: "Customers", icon: User },
  { href: "/site-visits", label: "Site Visits", icon: CalendarCheck },
  { href: "/quotations", label: "Quotations", icon: FileText },
  { href: "/projects", label: "Projects", icon: Sun },
  { href: "/vendors", label: "Vendors", icon: Building2 },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/reports", label: "Reports", icon: TrendingUp },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 flex-col border-r border-slate-200 bg-navy-900 px-3 py-6 lg:flex">
      <div className="mb-8 flex items-center gap-2 px-3">
        <Sun className="h-6 w-6 text-primary" />
        <span className="text-lg font-semibold text-white">Zenrise</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-primary text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
