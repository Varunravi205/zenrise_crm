"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { formatDate, titleCase } from "@/lib/utils";
import type { AppUser, Lead, LookupItem } from "@/lib/types";

const STATUS_OPTIONS = ["new", "contacted", "site_visit_scheduled", "quoted", "won", "lost"];

const EMPTY_FORM = {
  customer_name: "",
  phone: "",
  email: "",
  interest_kw: "",
  source_id: "",
  assigned_to: "",
  next_followup_date: "",
};

export default function LeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sources, setSources] = useState<LookupItem[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadLeads = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (sourceId) params.set("source_id", sourceId);
    if (assignedTo) params.set("assigned_to", assignedTo);
    api
      .get<Lead[]>(`/leads?${params.toString()}`)
      .then(setLeads)
      .finally(() => setLoading(false));
  }, [search, status, sourceId, assignedTo]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    api.get<LookupItem[]>("/settings/lead-sources").then(setSources).catch(() => {});
    api.get<AppUser[]>("/settings/users").then(setUsers).catch(() => {});
  }, []);

  function userName(id: string | null) {
    return users.find((u) => u.id === id)?.name ?? "Unassigned";
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/leads", {
        ...form,
        interest_kw: form.interest_kw ? Number(form.interest_kw) : undefined,
        source_id: form.source_id || undefined,
        assigned_to: form.assigned_to || undefined,
        next_followup_date: form.next_followup_date || undefined,
        email: form.email || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      loadLeads();
    } finally {
      setSubmitting(false);
    }
  }

  const columns: Column<Lead>[] = [
    { header: "Lead ID", accessor: (l) => <span className="font-medium text-navy">{l.lead_code}</span> },
    { header: "Customer", accessor: (l) => l.customer_name },
    { header: "Phone", accessor: (l) => l.phone },
    { header: "Interest", accessor: (l) => (l.interest_kw ? `${l.interest_kw} kW` : "—") },
    { header: "Assigned", accessor: (l) => userName(l.assigned_to) },
    { header: "Status", accessor: (l) => <StatusBadge status={l.status} /> },
    { header: "Followup", accessor: (l) => formatDate(l.next_followup_date) },
  ];

  return (
    <>
      <Topbar title="Leads" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads…"
              className="input w-56"
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto">
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </select>
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="input w-auto">
              <option value="">All sources</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="input w-auto">
              <option value="">All assignees</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Lead
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={leads}
          keyField={(l) => l.id}
          loading={loading}
          onRowClick={(l) => router.push(`/leads/${l.id}`)}
        />
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Lead">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Customer name"
            className="input"
            value={form.customer_name}
            onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          />
          <input
            required
            placeholder="Phone"
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <input
            type="email"
            placeholder="Email (optional)"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            type="number"
            step="0.1"
            placeholder="Interest (kW)"
            className="input"
            value={form.interest_kw}
            onChange={(e) => setForm({ ...form, interest_kw: e.target.value })}
          />
          <select
            className="input"
            value={form.source_id}
            onChange={(e) => setForm({ ...form, source_id: e.target.value })}
          >
            <option value="">Select source</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={form.assigned_to}
            onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
          >
            <option value="">Assign to…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="input"
            value={form.next_followup_date}
            onChange={(e) => setForm({ ...form, next_followup_date: e.target.value })}
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Creating…" : "Create Lead"}
          </button>
        </form>
      </Modal>
    </>
  );
}
