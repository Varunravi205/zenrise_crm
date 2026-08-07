"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/apiClient";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, titleCase } from "@/lib/utils";
import type { AppUser, LookupItem } from "@/lib/types";

type ReportKey = "lead-conversion" | "revenue" | "sales-performance" | "vendor-performance" | "project-status";

const REPORT_TABS: { key: ReportKey; label: string; exportName: string }[] = [
  { key: "lead-conversion", label: "Lead Conversion", exportName: "leads" },
  { key: "revenue", label: "Revenue", exportName: "quotations" },
  { key: "sales-performance", label: "Sales Performance", exportName: "leads" },
  { key: "vendor-performance", label: "Vendor Performance", exportName: "vendors" },
  { key: "project-status", label: "Project Status", exportName: "projects" },
];

interface LeadConversionReport {
  by_status: Record<string, number>;
  total_leads: number;
  won: number;
  conversion_rate: number;
}
interface RevenueReport {
  total_quoted: number;
  total_accepted: number;
  count: number;
}
type SalesPerformanceReport = Record<string, { total: number; won: number }>;
interface VendorPerformanceRow {
  id: string;
  name: string;
  category: string | null;
  rating: number | null;
}
interface ProjectStatusRow {
  project_code: string;
  stages_completed: number;
  stages_total: number;
}

async function downloadCsv(reportName: string) {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
  const res = await fetch(`${apiUrl}/reports/export/${reportName}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${reportName}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [tab, setTab] = useState<ReportKey>("lead-conversion");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [districts, setDistricts] = useState<LookupItem[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);

  const [leadConversion, setLeadConversion] = useState<LeadConversionReport | null>(null);
  const [revenue, setRevenue] = useState<RevenueReport | null>(null);
  const [salesPerformance, setSalesPerformance] = useState<SalesPerformanceReport>({});
  const [vendorPerformance, setVendorPerformance] = useState<VendorPerformanceRow[]>([]);
  const [projectStatus, setProjectStatus] = useState<ProjectStatusRow[]>([]);

  useEffect(() => {
    api.get<LookupItem[]>("/settings/districts").then(setDistricts).catch(() => {});
    api.get<AppUser[]>("/settings/users").then(setUsers).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (start) params.set("start", start);
    if (end) params.set("end", end);

    if (tab === "lead-conversion") {
      if (districtId) params.set("district_id", districtId);
      api.get<LeadConversionReport>(`/reports/lead-conversion?${params.toString()}`).then(setLeadConversion).catch(() => {});
    }
    if (tab === "revenue") {
      api.get<RevenueReport>(`/reports/revenue?${params.toString()}`).then(setRevenue).catch(() => {});
    }
    if (tab === "sales-performance") {
      api.get<SalesPerformanceReport>(`/reports/sales-performance?${params.toString()}`).then(setSalesPerformance).catch(() => {});
    }
    if (tab === "vendor-performance") {
      api.get<VendorPerformanceRow[]>("/reports/vendor-performance").then(setVendorPerformance).catch(() => {});
    }
    if (tab === "project-status") {
      api.get<ProjectStatusRow[]>("/reports/project-status").then(setProjectStatus).catch(() => {});
    }
  }, [tab, start, end, districtId]);

  function userName(id: string) {
    if (id === "unassigned") return "Unassigned";
    return users.find((u) => u.id === id)?.name ?? id;
  }

  const activeExportName = REPORT_TABS.find((t) => t.key === tab)?.exportName ?? "leads";

  return (
    <>
      <Topbar title="Reports" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
          {REPORT_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 text-sm font-medium ${
                tab === t.key ? "border-b-2 border-primary text-primary" : "text-slate-500 hover:text-navy"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input type="date" className="input w-auto" value={start} onChange={(e) => setStart(e.target.value)} />
          <span className="text-slate-400">to</span>
          <input type="date" className="input w-auto" value={end} onChange={(e) => setEnd(e.target.value)} />
          {tab === "lead-conversion" && (
            <select className="input w-auto" value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
              <option value="">All districts</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="btn-secondary ml-auto" onClick={() => downloadCsv(activeExportName)}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>

        {tab === "lead-conversion" && leadConversion && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card">
              <p className="text-sm text-slate-500">Total Leads</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{leadConversion.total_leads}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-500">Won</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{leadConversion.won}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-500">Conversion Rate</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{leadConversion.conversion_rate}%</p>
            </div>
            <div className="card sm:col-span-3">
              <h3 className="mb-3 font-semibold text-navy">By Status</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(leadConversion.by_status).map(([status, count]) => (
                  <li key={status} className="flex items-center justify-between">
                    <span className="text-slate-600">{titleCase(status)}</span>
                    <span className="font-medium text-navy">{count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "revenue" && revenue && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card">
              <p className="text-sm text-slate-500">Total Quoted</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{formatCurrency(revenue.total_quoted)}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-500">Total Accepted</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{formatCurrency(revenue.total_accepted)}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-500">Quotations</p>
              <p className="mt-1 text-2xl font-semibold text-navy">{revenue.count}</p>
            </div>
          </div>
        )}

        {tab === "sales-performance" && (
          <div className="card">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2">Sales Executive</th>
                  <th className="py-2 text-right">Total Leads</th>
                  <th className="py-2 text-right">Won</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(salesPerformance).map(([userId, stats]) => (
                  <tr key={userId}>
                    <td className="py-2">{userName(userId)}</td>
                    <td className="py-2 text-right">{stats.total}</td>
                    <td className="py-2 text-right">{stats.won}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "vendor-performance" && (
          <div className="card">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2">Vendor</th>
                  <th className="py-2">Category</th>
                  <th className="py-2 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vendorPerformance.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2">{v.name}</td>
                    <td className="py-2">{v.category ?? "—"}</td>
                    <td className="py-2 text-right">{v.rating ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "project-status" && (
          <div className="card">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2">Project</th>
                  <th className="py-2 text-right">Stages Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projectStatus.map((p) => (
                  <tr key={p.project_code}>
                    <td className="py-2">{p.project_code}</td>
                    <td className="py-2 text-right">
                      {p.stages_completed} / {p.stages_total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
