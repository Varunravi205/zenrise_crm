"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import type { Customer, LookupItem } from "@/lib/types";

const EMPTY_FORM = { name: "", phone: "", email: "", district_id: "", address: "" };

export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [districts, setDistricts] = useState<LookupItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    api
      .get<Customer[]>(`/customers?${params.toString()}`)
      .then(setCustomers)
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get<LookupItem[]>("/settings/districts").then(setDistricts).catch(() => {});
  }, []);

  function districtName(id: string | null) {
    return districts.find((d) => d.id === id)?.name ?? "—";
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/customers", {
        ...form,
        email: form.email || undefined,
        district_id: form.district_id || undefined,
        address: form.address || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Topbar title="Customers" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers…"
              className="input pl-9"
            />
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Customer
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : customers.length === 0 ? (
          <p className="text-sm text-slate-400">No customers found.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customers.map((c) => (
              <button
                key={c.id}
                onClick={() => router.push(`/customers/${c.id}`)}
                className="card text-left transition hover:shadow-md"
              >
                <p className="font-semibold text-navy">{c.name}</p>
                <p className="text-sm text-slate-500">{c.phone}</p>
                <p className="mt-2 text-xs text-slate-400">{districtName(c.district_id)}</p>
              </button>
            ))}
          </div>
        )}
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Customer">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required placeholder="Phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input type="email" placeholder="Email (optional)" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <select className="input" value={form.district_id} onChange={(e) => setForm({ ...form, district_id: e.target.value })}>
            <option value="">Select district</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <textarea placeholder="Address" className="input" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Creating…" : "Create Customer"}
          </button>
        </form>
      </Modal>
    </>
  );
}
