"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Star } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import type { Vendor } from "@/lib/types";

const EMPTY_FORM = { name: "", category: "", contact_name: "", contact_phone: "", contact_email: "", rating: "" };

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<Vendor[]>("/vendors")
      .then(setVendors)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(vendor: Vendor) {
    setEditingId(vendor.id);
    setForm({
      name: vendor.name,
      category: vendor.category ?? "",
      contact_name: vendor.contact_name ?? "",
      contact_phone: vendor.contact_phone ?? "",
      contact_email: vendor.contact_email ?? "",
      rating: vendor.rating?.toString() ?? "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...form,
      category: form.category || undefined,
      contact_name: form.contact_name || undefined,
      contact_phone: form.contact_phone || undefined,
      contact_email: form.contact_email || undefined,
      rating: form.rating ? Number(form.rating) : undefined,
    };
    try {
      if (editingId) {
        await api.put(`/vendors/${editingId}`, payload);
      } else {
        await api.post("/vendors", payload);
      }
      setModalOpen(false);
      load();
    } finally {
      setSubmitting(false);
    }
  }

  const columns: Column<Vendor>[] = [
    { header: "Name", accessor: (v) => <span className="font-medium text-navy">{v.name}</span> },
    { header: "Category", accessor: (v) => v.category ?? "—" },
    { header: "Contact", accessor: (v) => v.contact_name ?? "—" },
    { header: "Phone", accessor: (v) => v.contact_phone ?? "—" },
    {
      header: "Rating",
      accessor: (v) =>
        v.rating ? (
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-warning text-warning" /> {v.rating}
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <>
      <Topbar title="Vendors" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex items-center justify-end">
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Vendor
          </button>
        </div>

        <DataTable columns={columns} rows={vendors} keyField={(v) => v.id} loading={loading} onRowClick={openEdit} />
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Vendor" : "New Vendor"}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input required placeholder="Name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Category" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input placeholder="Contact name" className="input" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
          <input placeholder="Contact phone" className="input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
          <input type="email" placeholder="Contact email" className="input" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          <input type="number" step="0.1" min="0" max="5" placeholder="Rating (0-5)" className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Saving…" : "Save Vendor"}
          </button>
        </form>
      </Modal>
    </>
  );
}
