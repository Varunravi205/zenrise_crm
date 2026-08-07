"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/apiClient";
import type { AppUser, Company, LookupItem, Role } from "@/lib/types";

type TabKey = "company" | "users" | "roles" | "lead-sources" | "districts";

const TABS: { key: TabKey; label: string }[] = [
  { key: "company", label: "Company" },
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles" },
  { key: "lead-sources", label: "Lead Sources" },
  { key: "districts", label: "Districts" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<TabKey>("company");

  return (
    <>
      <Topbar title="Settings" />
      <main className="flex-1 space-y-4 p-6">
        <div className="flex flex-wrap gap-1 border-b border-slate-200">
          {TABS.map((t) => (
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

        {tab === "company" && <CompanySettings />}
        {tab === "users" && <UsersSettings />}
        {tab === "roles" && <RolesSettings />}
        {tab === "lead-sources" && <LookupSettings resource="lead-sources" title="Lead Sources" />}
        {tab === "districts" && <LookupSettings resource="districts" title="Districts" />}
      </main>
    </>
  );
}

function CompanySettings() {
  const [company, setCompany] = useState<Company | null>(null);
  const [form, setForm] = useState({ name: "", quotation_prefix: "", project_prefix: "", financial_year_start_month: "4" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<Company>("/settings/company").then((data) => {
      setCompany(data);
      setForm({
        name: data.name,
        quotation_prefix: data.quotation_prefix,
        project_prefix: data.project_prefix,
        financial_year_start_month: String(data.financial_year_start_month),
      });
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/settings/company", { ...form, financial_year_start_month: Number(form.financial_year_start_month) });
      load();
    } finally {
      setSaving(false);
    }
  }

  if (!company) return <p className="text-sm text-slate-400">Loading…</p>;

  return (
    <form onSubmit={handleSubmit} className="card max-w-lg space-y-3">
      <div>
        <label className="mb-1 block text-sm font-medium text-navy">Company Name</label>
        <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-navy">Quotation Prefix</label>
        <input className="input" value={form.quotation_prefix} onChange={(e) => setForm({ ...form, quotation_prefix: e.target.value })} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-navy">Project Prefix</label>
        <input className="input" value={form.project_prefix} onChange={(e) => setForm({ ...form, project_prefix: e.target.value })} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-navy">Financial Year Start Month</label>
        <select
          className="input"
          value={form.financial_year_start_month}
          onChange={(e) => setForm({ ...form, financial_year_start_month: e.target.value })}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
            <option key={month} value={month}>
              {new Date(2000, month - 1, 1).toLocaleString("en-US", { month: "long" })}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? "Saving…" : "Save Changes"}
      </button>
    </form>
  );
}

function UsersSettings() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [form, setForm] = useState({ role_id: "", status: "active" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<AppUser[]>("/settings/users").then(setUsers).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    api.get<Role[]>("/settings/roles").then(setRoles).catch(() => {});
  }, [load]);

  function roleName(id: string | null) {
    return roles.find((r) => r.id === id)?.name ?? "—";
  }

  function openEdit(user: AppUser) {
    setEditing(user);
    setForm({ role_id: user.role_id ?? "", status: user.status });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/settings/users/${editing.id}`, { role_id: form.role_id || undefined, status: form.status });
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-max text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500">
              <th className="py-2">Name</th>
              <th className="py-2">Email</th>
              <th className="py-2">Role</th>
              <th className="py-2">Status</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2">{u.name}</td>
                <td className="py-2">{u.email}</td>
                <td className="py-2">{roleName(u.role_id)}</td>
                <td className="py-2">
                  <StatusBadge status={u.status} />
                </td>
                <td className="py-2 text-right">
                  <button className="text-primary hover:underline" onClick={() => openEdit(u)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name ?? "User"}`}>
        <form onSubmit={handleSave} className="space-y-3">
          <select className="input" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })}>
            <option value="">No role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            Save
          </button>
        </form>
      </Modal>
    </>
  );
}

function RolesSettings() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<Role[]>("/settings/roles").then(setRoles).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/settings/roles", { name });
      setModalOpen(false);
      setName("");
      load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="card">
        <div className="mb-3 flex justify-end">
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Role
          </button>
        </div>
        <ul className="divide-y divide-slate-100 text-sm">
          {roles.map((r) => (
            <li key={r.id} className="py-2 text-navy">
              {r.name}
            </li>
          ))}
        </ul>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Role">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required className="input" placeholder="Role name" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" disabled={saving} className="btn-primary w-full">
            Create
          </button>
        </form>
      </Modal>
    </>
  );
}

function LookupSettings({ resource, title }: { resource: "lead-sources" | "districts"; title: string }) {
  const [items, setItems] = useState<LookupItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<LookupItem[]>(`/settings/${resource}`).then(setItems).catch(() => {});
  }, [resource]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/settings/${resource}`, { name });
      setModalOpen(false);
      setName("");
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(`Remove this ${title.toLowerCase()} entry?`)) return;
    await api.del(`/settings/${resource}/${id}`);
    load();
  }

  return (
    <>
      <div className="card">
        <div className="mb-3 flex justify-end">
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New {title.slice(0, -1)}
          </button>
        </div>
        <ul className="divide-y divide-slate-100 text-sm">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-2">
              <span className="text-navy">{item.name}</span>
              <button className="text-danger hover:underline" onClick={() => handleDelete(item.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`New ${title.slice(0, -1)}`}>
        <form onSubmit={handleCreate} className="space-y-3">
          <input required className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" disabled={saving} className="btn-primary w-full">
            Create
          </button>
        </form>
      </Modal>
    </>
  );
}
