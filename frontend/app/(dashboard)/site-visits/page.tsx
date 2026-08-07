"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { formatDateTime } from "@/lib/utils";
import type { AppUser, Customer, SiteVisit } from "@/lib/types";

const EMPTY_FORM = { customer_id: "", engineer_id: "", visit_date: "", notes: "" };

export default function SiteVisitsPage() {
  const router = useRouter();
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<SiteVisit[]>("/site-visits")
      .then(setVisits)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get<Customer[]>("/customers?limit=200").then(setCustomers).catch(() => {});
    api.get<AppUser[]>("/settings/users").then(setUsers).catch(() => {});
  }, []);

  function customerName(cid: string | null) {
    return customers.find((c) => c.id === cid)?.name ?? "—";
  }
  function engineerName(uid: string | null) {
    return users.find((u) => u.id === uid)?.name ?? "Unassigned";
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/site-visits", {
        customer_id: form.customer_id || undefined,
        engineer_id: form.engineer_id || undefined,
        visit_date: new Date(form.visit_date).toISOString(),
        notes: form.notes || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } finally {
      setSubmitting(false);
    }
  }

  const columns: Column<SiteVisit>[] = [
    { header: "Visit ID", accessor: (v) => <span className="font-medium text-navy">{v.visit_code}</span> },
    { header: "Customer", accessor: (v) => customerName(v.customer_id) },
    { header: "Engineer", accessor: (v) => engineerName(v.engineer_id) },
    { header: "Date", accessor: (v) => formatDateTime(v.visit_date) },
    { header: "Status", accessor: (v) => <StatusBadge status={v.status} /> },
  ];

  return (
    <>
      <Topbar title="Site Visits" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex items-center justify-between">
          <button type="button" className="btn-secondary" onClick={() => router.push("/calendar")}>
            View Calendar
          </button>
          <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Visit
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={visits}
          keyField={(v) => v.id}
          loading={loading}
          onRowClick={(v) => router.push(`/site-visits/${v.id}`)}
        />
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Site Visit">
        <form onSubmit={handleCreate} className="space-y-3">
          <select required className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="input" value={form.engineer_id} onChange={(e) => setForm({ ...form, engineer_id: e.target.value })}>
            <option value="">Assign engineer</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            required
            className="input"
            value={form.visit_date}
            onChange={(e) => setForm({ ...form, visit_date: e.target.value })}
          />
          <textarea className="input" rows={2} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Scheduling…" : "Schedule"}
          </button>
        </form>
      </Modal>
    </>
  );
}
