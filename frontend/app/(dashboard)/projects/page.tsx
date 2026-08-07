"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import type { AppUser, Customer, Project } from "@/lib/types";

const EMPTY_FORM = { customer_id: "", system_capacity_kw: "", coordinator_id: "", engineer_id: "" };

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<Project[]>("/projects")
      .then(setProjects)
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
  function userName(uid: string | null) {
    return users.find((u) => u.id === uid)?.name ?? "—";
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/projects", {
        customer_id: form.customer_id,
        system_capacity_kw: form.system_capacity_kw ? Number(form.system_capacity_kw) : undefined,
        coordinator_id: form.coordinator_id || undefined,
        engineer_id: form.engineer_id || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } finally {
      setSubmitting(false);
    }
  }

  const columns: Column<Project>[] = [
    { header: "Project", accessor: (p) => <span className="font-medium text-navy">{p.project_code}</span> },
    { header: "Customer", accessor: (p) => customerName(p.customer_id) },
    { header: "System Capacity", accessor: (p) => (p.system_capacity_kw ? `${p.system_capacity_kw} kW` : "—") },
    { header: "Coordinator", accessor: (p) => userName(p.coordinator_id) },
    { header: "Engineer", accessor: (p) => userName(p.engineer_id) },
  ];

  return (
    <>
      <Topbar title="Projects" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex items-center justify-end">
          <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Project
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={projects}
          keyField={(p) => p.id}
          loading={loading}
          onRowClick={(p) => router.push(`/projects/${p.id}`)}
        />
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Project">
        <form onSubmit={handleCreate} className="space-y-3">
          <select required className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.1"
            placeholder="System Capacity (kW)"
            className="input"
            value={form.system_capacity_kw}
            onChange={(e) => setForm({ ...form, system_capacity_kw: e.target.value })}
          />
          <select className="input" value={form.coordinator_id} onChange={(e) => setForm({ ...form, coordinator_id: e.target.value })}>
            <option value="">Assign coordinator</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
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
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Creating…" : "Create Project"}
          </button>
        </form>
      </Modal>
    </>
  );
}
