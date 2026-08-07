"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { Pencil, Upload } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { createClient } from "@/lib/supabase/client";
import { formatDate, formatDateTime } from "@/lib/utils";
import type {
  ActivityLogEntry,
  Customer,
  CustomerDocument,
  Project,
  Quotation,
  SiteVisit,
} from "@/lib/types";

type TabKey = "projects" | "quotations" | "site-visits" | "documents" | "timeline";

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [tab, setTab] = useState<TabKey>("projects");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [siteVisits, setSiteVisits] = useState<SiteVisit[]>([]);
  const [documents, setDocuments] = useState<CustomerDocument[]>([]);
  const [timeline, setTimeline] = useState<ActivityLogEntry[]>([]);

  const loadCustomer = useCallback(() => {
    api.get<Customer>(`/customers/${id}`).then((data) => {
      setCustomer(data);
      setEditForm({ name: data.name, phone: data.phone, email: data.email ?? "", address: data.address ?? "" });
    });
  }, [id]);

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);

  useEffect(() => {
    if (tab === "projects") api.get<Project[]>(`/customers/${id}/projects`).then(setProjects).catch(() => {});
    if (tab === "quotations") api.get<Quotation[]>(`/customers/${id}/quotations`).then(setQuotations).catch(() => {});
    if (tab === "site-visits") api.get<SiteVisit[]>(`/customers/${id}/site-visits`).then(setSiteVisits).catch(() => {});
    if (tab === "documents") api.get<CustomerDocument[]>(`/customers/${id}/documents`).then(setDocuments).catch(() => {});
    if (tab === "timeline") api.get<ActivityLogEntry[]>(`/customers/${id}/timeline`).then(setTimeline).catch(() => {});
  }, [tab, id]);

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/customers/${id}`, { ...editForm, email: editForm.email || undefined });
      setEditOpen(false);
      loadCustomer();
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const path = `${id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("customer-documents").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("customer-documents").getPublicUrl(path);
      await api.post(`/customers/${id}/documents`, { file_name: file.name, file_url: data.publicUrl });
      api.get<CustomerDocument[]>(`/customers/${id}/documents`).then(setDocuments);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  if (!customer) {
    return (
      <>
        <Topbar title="Customer" />
        <main className="flex-1 p-6 text-sm text-slate-400">Loading…</main>
      </>
    );
  }

  return (
    <>
      <Topbar title={customer.name} />
      <main className="flex-1 space-y-6 p-6">
        <div className="card flex flex-wrap items-start justify-between gap-4">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-slate-600 sm:grid-cols-3">
            <div>
              <dt className="text-slate-400">Phone</dt>
              <dd className="text-navy">{customer.phone}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Email</dt>
              <dd className="text-navy">{customer.email ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Address</dt>
              <dd className="text-navy">{customer.address ?? "—"}</dd>
            </div>
          </dl>
          <button className="btn-secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit
          </button>
        </div>

        <div className="card">
          <div className="mb-4 flex flex-wrap gap-1 border-b border-slate-100">
            {(["projects", "quotations", "site-visits", "documents", "timeline"] as TabKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 text-sm font-medium capitalize ${
                  tab === key ? "border-b-2 border-primary text-primary" : "text-slate-500 hover:text-navy"
                }`}
              >
                {key.replace("-", " ")}
              </button>
            ))}
          </div>

          {tab === "projects" && (
            <ul className="divide-y divide-slate-100">
              {projects.length === 0 && <li className="py-2 text-sm text-slate-400">No projects yet.</li>}
              {projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <button className="font-medium text-navy hover:text-primary" onClick={() => router.push(`/projects/${p.id}`)}>
                    {p.project_code}
                  </button>
                  <span className="text-slate-500">{p.system_capacity_kw ? `${p.system_capacity_kw} kW` : "—"}</span>
                </li>
              ))}
            </ul>
          )}

          {tab === "quotations" && (
            <ul className="divide-y divide-slate-100">
              {quotations.length === 0 && <li className="py-2 text-sm text-slate-400">No quotations yet.</li>}
              {quotations.map((q) => (
                <li key={q.id} className="flex items-center justify-between py-3 text-sm">
                  <button className="font-medium text-navy hover:text-primary" onClick={() => router.push(`/quotations/${q.id}`)}>
                    {q.quotation_code} (v{q.version})
                  </button>
                  <StatusBadge status={q.status} />
                </li>
              ))}
            </ul>
          )}

          {tab === "site-visits" && (
            <ul className="divide-y divide-slate-100">
              {siteVisits.length === 0 && <li className="py-2 text-sm text-slate-400">No site visits yet.</li>}
              {siteVisits.map((v) => (
                <li key={v.id} className="flex items-center justify-between py-3 text-sm">
                  <button className="font-medium text-navy hover:text-primary" onClick={() => router.push(`/site-visits/${v.id}`)}>
                    {v.visit_code}
                  </button>
                  <span className="text-slate-500">{formatDateTime(v.visit_date)}</span>
                  <StatusBadge status={v.status} />
                </li>
              ))}
            </ul>
          )}

          {tab === "documents" && (
            <div className="space-y-4">
              <label className="btn-secondary inline-flex cursor-pointer">
                <Upload className="h-4 w-4" /> {uploading ? "Uploading…" : "Upload Document"}
                <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
              <ul className="divide-y divide-slate-100">
                {documents.length === 0 && <li className="py-2 text-sm text-slate-400">No documents uploaded.</li>}
                {documents.map((d) => (
                  <li key={d.id} className="py-3 text-sm">
                    <a href={d.file_url} target="_blank" rel="noreferrer" className="font-medium text-navy hover:text-primary">
                      {d.file_name}
                    </a>
                    <p className="text-xs text-slate-400">{formatDate(d.created_at)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "timeline" && (
            <ul className="space-y-3">
              {timeline.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
              {timeline.map((entry) => (
                <li key={entry.id} className="text-sm">
                  <p className="text-navy">{entry.description ?? entry.action}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(entry.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Customer">
        <form onSubmit={handleEdit} className="space-y-3">
          <input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Name" />
          <input className="input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="Phone" />
          <input className="input" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="Email" />
          <textarea className="input" rows={2} value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} placeholder="Address" />
          <button type="submit" disabled={busy} className="btn-primary w-full">
            Save changes
          </button>
        </form>
      </Modal>
    </>
  );
}
