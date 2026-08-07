"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Customer, Quotation } from "@/lib/types";

interface ItemRow {
  description: string;
  quantity: string;
  unit_price: string;
}

const EMPTY_ITEM: ItemRow = { description: "", quantity: "1", unit_price: "" };

// useSearchParams() (used to prefill customer/lead when arriving from a
// lead's "Send Quotation" button) requires a Suspense boundary in the App
// Router, hence the wrapper default export below.
export default function QuotationsPage() {
  return (
    <Suspense fallback={null}>
      <QuotationsPageContent />
    </Suspense>
  );
}

function QuotationsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState(searchParams.get("customer_id") ?? "");
  const [validUntil, setValidUntil] = useState("");
  const [items, setItems] = useState<ItemRow[]>([{ ...EMPTY_ITEM }]);
  const [submitting, setSubmitting] = useState(false);

  const leadId = searchParams.get("lead_id") ?? undefined;

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<Quotation[]>("/quotations")
      .then(setQuotations)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get<Customer[]>("/customers?limit=200").then(setCustomers).catch(() => {});
  }, []);

  useEffect(() => {
    if (searchParams.get("lead_id") || searchParams.get("customer_id")) {
      setModalOpen(true);
    }
  }, [searchParams]);

  function customerName(cid: string | null) {
    return customers.find((c) => c.id === cid)?.name ?? "—";
  }

  const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/quotations", {
        customer_id: customerId || undefined,
        lead_id: leadId,
        valid_until: validUntil || undefined,
        items: items
          .filter((i) => i.description && i.unit_price)
          .map((i) => ({ description: i.description, quantity: Number(i.quantity) || 1, unit_price: Number(i.unit_price) })),
      });
      setModalOpen(false);
      setItems([{ ...EMPTY_ITEM }]);
      setValidUntil("");
      load();
    } finally {
      setSubmitting(false);
    }
  }

  const columns: Column<Quotation>[] = [
    { header: "Quotation ID", accessor: (q) => <span className="font-medium text-navy">{q.quotation_code}</span> },
    { header: "Version", accessor: (q) => `v${q.version}` },
    { header: "Customer", accessor: (q) => customerName(q.customer_id) },
    { header: "Amount", accessor: (q) => formatCurrency(q.amount) },
    { header: "Status", accessor: (q) => <StatusBadge status={q.status} /> },
    { header: "Valid Until", accessor: (q) => formatDate(q.valid_until) },
  ];

  return (
    <>
      <Topbar title="Quotations" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex items-center justify-end">
          <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Create Quotation
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={quotations}
          keyField={(q) => q.id}
          loading={loading}
          onRowClick={(q) => router.push(`/quotations/${q.id}`)}
        />
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Quotation" wide>
        <form onSubmit={handleCreate} className="space-y-4">
          <select required className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input type="date" className="input" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} placeholder="Valid until" />

          <div className="space-y-2">
            <p className="text-sm font-medium text-navy">Line Items</p>
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))}
                />
                <input
                  className="input w-20"
                  type="number"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, quantity: e.target.value } : it)))}
                />
                <input
                  className="input w-32"
                  type="number"
                  placeholder="Unit Price"
                  value={item.unit_price}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, unit_price: e.target.value } : it)))}
                />
                <button
                  type="button"
                  onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setItems([...items, { ...EMPTY_ITEM }])}>
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>

          <p className="text-right text-lg font-semibold text-navy">Total: {formatCurrency(total)}</p>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Creating…" : "Create Quotation"}
          </button>
        </form>
      </Modal>
    </>
  );
}
