"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Download, Plus, RefreshCw, Send, Trash2, XCircle } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import type { Quotation, QuotationItem } from "@/lib/types";

interface ItemRow {
  description: string;
  quantity: string;
  unit_price: string;
}

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [history, setHistory] = useState<Quotation[]>([]);
  const [busy, setBusy] = useState(false);

  const [reviseOpen, setReviseOpen] = useState(false);
  const [reviseItems, setReviseItems] = useState<ItemRow[]>([]);
  const [reviseValidUntil, setReviseValidUntil] = useState("");
  const [revising, setRevising] = useState(false);

  const load = useCallback(() => {
    api.get<Quotation>(`/quotations/${id}`).then(setQuotation);
    api.get<QuotationItem[]>(`/quotations/${id}/items`).then(setItems).catch(() => {});
    api.get<Quotation[]>(`/quotations/${id}/history`).then(setHistory).catch(() => {});
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(action: "send" | "accept" | "reject") {
    setBusy(true);
    try {
      await api.post(`/quotations/${id}/${action}`);
      load();
    } finally {
      setBusy(false);
    }
  }

  async function handleViewPdf() {
    setBusy(true);
    try {
      const updated = await api.get<Quotation>(`/quotations/${id}/pdf`);
      setQuotation(updated);
      if (updated.pdf_url) window.open(updated.pdf_url, "_blank");
    } finally {
      setBusy(false);
    }
  }

  function openRevise() {
    setReviseItems(items.map((i) => ({ description: i.description, quantity: String(i.quantity), unit_price: String(i.unit_price) })));
    setReviseValidUntil(quotation?.valid_until ?? "");
    setReviseOpen(true);
  }

  async function handleRevise(e: FormEvent) {
    e.preventDefault();
    setRevising(true);
    try {
      const created = await api.post<Quotation>(`/quotations/${id}/revise`, {
        customer_id: quotation?.customer_id ?? undefined,
        lead_id: quotation?.lead_id ?? undefined,
        valid_until: reviseValidUntil || undefined,
        items: reviseItems
          .filter((i) => i.description && i.unit_price)
          .map((i) => ({ description: i.description, quantity: Number(i.quantity) || 1, unit_price: Number(i.unit_price) })),
      });
      setReviseOpen(false);
      router.push(`/quotations/${created.id}`);
    } finally {
      setRevising(false);
    }
  }

  const reviseTotal = reviseItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0),
    0
  );

  if (!quotation) {
    return (
      <>
        <Topbar title="Quotation" />
        <main className="flex-1 p-6 text-sm text-slate-400">Loading…</main>
      </>
    );
  }

  return (
    <>
      <Topbar title={`${quotation.quotation_code} (v${quotation.version})`} />
      <main className="flex-1 space-y-6 p-6">
        <div className="card flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <StatusBadge status={quotation.status} />
            <span className="text-sm text-slate-500">Valid until {formatDate(quotation.valid_until)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" disabled={busy} onClick={handleViewPdf}>
              <Download className="h-4 w-4" /> PDF
            </button>
            {quotation.status === "draft" && (
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => runAction("send")}>
                <Send className="h-4 w-4" /> Send
              </button>
            )}
            <button type="button" className="btn-secondary" disabled={busy} onClick={openRevise}>
              <RefreshCw className="h-4 w-4" /> Revise
            </button>
            {quotation.status !== "accepted" && (
              <button type="button" className="btn-primary" disabled={busy} onClick={() => runAction("accept")}>
                <CheckCircle2 className="h-4 w-4" /> Accept
              </button>
            )}
            {quotation.status !== "rejected" && (
              <button type="button" className="btn-secondary text-danger" disabled={busy} onClick={() => runAction("reject")}>
                <XCircle className="h-4 w-4" /> Reject
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold text-navy">Line Items</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-2">Description</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Unit Price</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2">{item.description}</td>
                  <td className="py-2 text-right">{item.quantity}</td>
                  <td className="py-2 text-right">{formatCurrency(item.unit_price)}</td>
                  <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-right text-lg font-semibold text-navy">Total: {formatCurrency(quotation.amount)}</p>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold text-navy">Version History</h2>
          <ul className="divide-y divide-slate-100">
            {history.map((v) => (
              <li key={v.id} className="flex items-center justify-between py-2 text-sm">
                <button type="button" className="font-medium text-navy hover:text-primary" onClick={() => router.push(`/quotations/${v.id}`)}>
                  v{v.version}
                </button>
                <span className="text-slate-500">{formatCurrency(v.amount)}</span>
                <span className="text-slate-400">{formatDateTime(v.created_at)}</span>
                <StatusBadge status={v.status} />
              </li>
            ))}
          </ul>
        </div>
      </main>

      <Modal open={reviseOpen} onClose={() => setReviseOpen(false)} title={`Revise ${quotation.quotation_code}`} wide>
        <form onSubmit={handleRevise} className="space-y-4">
          <input type="date" className="input" value={reviseValidUntil} onChange={(e) => setReviseValidUntil(e.target.value)} placeholder="Valid until" />

          <div className="space-y-2">
            {reviseItems.map((item, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => setReviseItems(reviseItems.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))}
                />
                <input
                  className="input w-20"
                  type="number"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => setReviseItems(reviseItems.map((it, i) => (i === idx ? { ...it, quantity: e.target.value } : it)))}
                />
                <input
                  className="input w-32"
                  type="number"
                  placeholder="Unit Price"
                  value={item.unit_price}
                  onChange={(e) => setReviseItems(reviseItems.map((it, i) => (i === idx ? { ...it, unit_price: e.target.value } : it)))}
                />
                <button
                  type="button"
                  onClick={() => setReviseItems(reviseItems.filter((_, i) => i !== idx))}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setReviseItems([...reviseItems, { description: "", quantity: "1", unit_price: "" }])}
            >
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>

          <p className="text-right text-lg font-semibold text-navy">Total: {formatCurrency(reviseTotal)}</p>

          <button type="submit" disabled={revising} className="btn-primary w-full">
            {revising ? "Creating revision…" : "Create Revision"}
          </button>
        </form>
      </Modal>
    </>
  );
}
