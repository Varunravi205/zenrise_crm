"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { CalendarPlus, Pencil, UserPlus, FileText, CheckCircle2 } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import { formatDate, formatDateTime } from "@/lib/utils";
import type {
  ActivityLogEntry,
  AppUser,
  FollowUp,
  Lead,
  Note,
  Quotation,
} from "@/lib/types";

type TabKey = "timeline" | "quotations" | "followups" | "notes";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [lead, setLead] = useState<Lead | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [tab, setTab] = useState<TabKey>("timeline");

  const [timeline, setTimeline] = useState<ActivityLogEntry[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [modal, setModal] = useState<"edit" | "assign" | "schedule" | null>(null);
  const [busy, setBusy] = useState(false);

  const [editForm, setEditForm] = useState({ customer_name: "", phone: "", email: "", interest_kw: "", notes: "" });
  const [assignTo, setAssignTo] = useState("");
  const [scheduleForm, setScheduleForm] = useState({ visit_date: "", engineer_id: "", notes: "" });
  const [noteBody, setNoteBody] = useState("");
  const [followupForm, setFollowupForm] = useState({ followup_date: "", notes: "" });

  const loadLead = useCallback(() => {
    api.get<Lead>(`/leads/${id}`).then((data) => {
      setLead(data);
      setEditForm({
        customer_name: data.customer_name,
        phone: data.phone,
        email: data.email ?? "",
        interest_kw: data.interest_kw?.toString() ?? "",
        notes: data.notes ?? "",
      });
    });
  }, [id]);

  useEffect(() => {
    loadLead();
    api.get<AppUser[]>("/settings/users").then(setUsers).catch(() => {});
  }, [loadLead]);

  useEffect(() => {
    if (tab === "timeline") api.get<ActivityLogEntry[]>(`/leads/${id}/timeline`).then(setTimeline).catch(() => {});
    if (tab === "quotations") api.get<Quotation[]>(`/leads/${id}/quotations`).then(setQuotations).catch(() => {});
    if (tab === "followups") api.get<FollowUp[]>(`/leads/${id}/followups`).then(setFollowups).catch(() => {});
    if (tab === "notes") api.get<Note[]>(`/leads/${id}/notes`).then(setNotes).catch(() => {});
  }, [tab, id]);

  function userName(uid: string | null) {
    return users.find((u) => u.id === uid)?.name ?? "Unassigned";
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/leads/${id}`, {
        ...editForm,
        interest_kw: editForm.interest_kw ? Number(editForm.interest_kw) : undefined,
        email: editForm.email || undefined,
      });
      setModal(null);
      loadLead();
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(e: FormEvent) {
    e.preventDefault();
    if (!assignTo) return;
    setBusy(true);
    try {
      await api.post(`/leads/${id}/assign`, { assigned_to: assignTo });
      setModal(null);
      loadLead();
    } finally {
      setBusy(false);
    }
  }

  async function handleSchedule(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/leads/${id}/schedule-visit`, {
        visit_date: new Date(scheduleForm.visit_date).toISOString(),
        engineer_id: scheduleForm.engineer_id || undefined,
        notes: scheduleForm.notes || undefined,
      });
      setModal(null);
      loadLead();
    } finally {
      setBusy(false);
    }
  }

  async function handleConvertToWon() {
    if (!confirm("Convert this lead to a won customer?")) return;
    await api.post(`/leads/${id}/convert-to-won`);
    loadLead();
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    await api.post<Note>(`/leads/${id}/notes`, { body: noteBody });
    setNoteBody("");
    api.get<Note[]>(`/leads/${id}/notes`).then(setNotes);
  }

  async function handleAddFollowup(e: FormEvent) {
    e.preventDefault();
    if (!followupForm.followup_date) return;
    await api.post<FollowUp>(`/leads/${id}/followups`, followupForm);
    setFollowupForm({ followup_date: "", notes: "" });
    api.get<FollowUp[]>(`/leads/${id}/followups`).then(setFollowups);
    loadLead();
  }

  if (!lead) {
    return (
      <>
        <Topbar title="Lead" />
        <main className="flex-1 p-6 text-sm text-slate-400">Loading…</main>
      </>
    );
  }

  return (
    <>
      <Topbar title={`Lead ${lead.lead_code}`} />
      <main className="flex-1 space-y-6 p-6">
        <div className="card flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-navy">{lead.customer_name}</h2>
              <StatusBadge status={lead.status} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-1 text-sm text-slate-600 sm:grid-cols-4">
              <div>
                <dt className="text-slate-400">Phone</dt>
                <dd>{lead.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Email</dt>
                <dd>{lead.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Interest</dt>
                <dd>{lead.interest_kw ? `${lead.interest_kw} kW` : "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Assigned to</dt>
                <dd>{userName(lead.assigned_to)}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Next Followup</dt>
                <dd>{formatDate(lead.next_followup_date)}</dd>
              </div>
            </dl>
            {lead.notes && <p className="mt-3 text-sm text-slate-600">{lead.notes}</p>}
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => setModal("edit")}>
              <Pencil className="h-4 w-4" /> Edit
            </button>
            <button className="btn-secondary" onClick={() => setModal("assign")}>
              <UserPlus className="h-4 w-4" /> Assign
            </button>
            <button className="btn-secondary" onClick={() => setModal("schedule")}>
              <CalendarPlus className="h-4 w-4" /> Schedule Visit
            </button>
            <button
              className="btn-secondary"
              onClick={() => router.push(`/quotations?lead_id=${lead.id}&customer_id=${lead.customer_id ?? ""}`)}
            >
              <FileText className="h-4 w-4" /> Send Quotation
            </button>
            {lead.status !== "won" && (
              <button className="btn-primary" onClick={handleConvertToWon}>
                <CheckCircle2 className="h-4 w-4" /> Convert to Won
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex gap-1 border-b border-slate-100">
            {(["timeline", "quotations", "followups", "notes"] as TabKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 text-sm font-medium capitalize ${
                  tab === key ? "border-b-2 border-primary text-primary" : "text-slate-500 hover:text-navy"
                }`}
              >
                {key}
              </button>
            ))}
          </div>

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

          {tab === "followups" && (
            <div className="space-y-4">
              <form onSubmit={handleAddFollowup} className="flex flex-wrap gap-2">
                <input
                  type="date"
                  required
                  className="input w-auto"
                  value={followupForm.followup_date}
                  onChange={(e) => setFollowupForm({ ...followupForm, followup_date: e.target.value })}
                />
                <input
                  placeholder="Note (optional)"
                  className="input flex-1"
                  value={followupForm.notes}
                  onChange={(e) => setFollowupForm({ ...followupForm, notes: e.target.value })}
                />
                <button type="submit" className="btn-primary">
                  Add
                </button>
              </form>
              <ul className="divide-y divide-slate-100">
                {followups.length === 0 && <li className="py-2 text-sm text-slate-400">No followups logged.</li>}
                {followups.map((f) => (
                  <li key={f.id} className="py-3 text-sm">
                    <p className="font-medium text-navy">{formatDate(f.followup_date)}</p>
                    {f.notes && <p className="text-slate-500">{f.notes}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-4">
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  placeholder="Add a note…"
                  className="input flex-1"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                />
                <button type="submit" className="btn-primary">
                  Add
                </button>
              </form>
              <ul className="divide-y divide-slate-100">
                {notes.length === 0 && <li className="py-2 text-sm text-slate-400">No notes yet.</li>}
                {notes.map((n) => (
                  <li key={n.id} className="py-3 text-sm">
                    <p className="text-navy">{n.body}</p>
                    <p className="text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title="Edit Lead">
        <form onSubmit={handleEdit} className="space-y-3">
          <input className="input" value={editForm.customer_name} onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })} placeholder="Customer name" />
          <input className="input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="Phone" />
          <input className="input" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="Email" />
          <input type="number" step="0.1" className="input" value={editForm.interest_kw} onChange={(e) => setEditForm({ ...editForm, interest_kw: e.target.value })} placeholder="Interest (kW)" />
          <textarea className="input" rows={3} value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} placeholder="Notes" />
          <button type="submit" disabled={busy} className="btn-primary w-full">
            Save changes
          </button>
        </form>
      </Modal>

      <Modal open={modal === "assign"} onClose={() => setModal(null)} title="Assign Lead">
        <form onSubmit={handleAssign} className="space-y-3">
          <select required className="input" value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
            <option value="">Select team member</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            Assign
          </button>
        </form>
      </Modal>

      <Modal open={modal === "schedule"} onClose={() => setModal(null)} title="Schedule Site Visit">
        <form onSubmit={handleSchedule} className="space-y-3">
          <input
            type="datetime-local"
            required
            className="input"
            value={scheduleForm.visit_date}
            onChange={(e) => setScheduleForm({ ...scheduleForm, visit_date: e.target.value })}
          />
          <select
            className="input"
            value={scheduleForm.engineer_id}
            onChange={(e) => setScheduleForm({ ...scheduleForm, engineer_id: e.target.value })}
          >
            <option value="">Assign engineer</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <textarea
            className="input"
            rows={2}
            placeholder="Notes (optional)"
            value={scheduleForm.notes}
            onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
          />
          <button type="submit" disabled={busy} className="btn-primary w-full">
            Schedule
          </button>
        </form>
      </Modal>
    </>
  );
}
