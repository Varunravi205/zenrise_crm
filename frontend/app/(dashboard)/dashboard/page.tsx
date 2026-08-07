"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Building2, IndianRupee, CalendarClock } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { KpiCard } from "@/components/ui/KpiCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FunnelChart } from "@/components/charts/FunnelChart";
import { StageChart } from "@/components/charts/StageChart";
import { api } from "@/lib/apiClient";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import type { ActivityLogEntry, DashboardSummary, Lead, SiteVisit } from "@/lib/types";

type StageCounts = { pending: number; in_progress: number; completed: number };

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [funnel, setFunnel] = useState<Record<string, number>>({});
  const [stages, setStages] = useState<Record<string, StageCounts>>({});
  const [todaysVisits, setTodaysVisits] = useState<SiteVisit[]>([]);
  const [followups, setFollowups] = useState<Lead[]>([]);
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);

  useEffect(() => {
    api.get<DashboardSummary>("/dashboard/summary").then(setSummary).catch(() => {});
    api.get<Record<string, number>>("/dashboard/funnel").then(setFunnel).catch(() => {});
    api.get<Record<string, StageCounts>>("/dashboard/stage-chart").then(setStages).catch(() => {});
    api.get<SiteVisit[]>("/dashboard/site-visits/today").then(setTodaysVisits).catch(() => {});
    api.get<Lead[]>("/dashboard/followups/upcoming").then(setFollowups).catch(() => {});
    api.get<ActivityLogEntry[]>("/dashboard/activities/recent").then(setActivities).catch(() => {});
  }, []);

  return (
    <>
      <Topbar title="Dashboard" />
      <main className="flex-1 space-y-6 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label="New Leads" value={summary?.new_leads ?? "—"} icon={Users} accent="primary" />
          <KpiCard label="Active Projects" value={summary?.active_projects ?? "—"} icon={Building2} accent="warning" />
          <KpiCard
            label="Revenue"
            value={summary ? formatCurrency(summary.revenue) : "—"}
            icon={IndianRupee}
            accent="success"
          />
          <KpiCard label="Followups Due" value={summary?.followups_due ?? "—"} icon={CalendarClock} accent="danger" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card">
            <h2 className="mb-2 font-semibold text-navy">Lead Conversion Funnel</h2>
            <FunnelChart data={funnel} />
          </div>
          <div className="card">
            <h2 className="mb-2 font-semibold text-navy">Project Stage Chart</h2>
            <StageChart data={stages} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="card">
            <h2 className="mb-3 font-semibold text-navy">Today&apos;s Site Visits</h2>
            <ul className="space-y-3">
              {todaysVisits.length === 0 && <li className="text-sm text-slate-400">No visits scheduled today.</li>}
              {todaysVisits.map((visit) => (
                <li key={visit.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-navy">{visit.visit_code}</p>
                    <p className="text-slate-500">{formatDateTime(visit.visit_date)}</p>
                  </div>
                  <StatusBadge status={visit.status} />
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="mb-3 font-semibold text-navy">Upcoming Followups</h2>
            <ul className="space-y-3">
              {followups.length === 0 && <li className="text-sm text-slate-400">Nothing due soon.</li>}
              {followups.map((lead) => (
                <li key={lead.id}>
                  <Link href={`/leads/${lead.id}`} className="flex items-center justify-between text-sm hover:text-primary">
                    <span className="font-medium text-navy">{lead.customer_name}</span>
                    <span className="text-slate-500">{formatDate(lead.next_followup_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="mb-3 font-semibold text-navy">Recent Activities</h2>
            <ul className="space-y-3">
              {activities.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
              {activities.map((entry) => (
                <li key={entry.id} className="text-sm">
                  <p className="text-navy">{entry.description ?? entry.action}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(entry.created_at)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </>
  );
}
