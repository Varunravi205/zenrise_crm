"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Upload } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { api } from "@/lib/apiClient";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import type { SiteVisit, SiteVisitPhoto } from "@/lib/types";

export default function SiteVisitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [visit, setVisit] = useState<SiteVisit | null>(null);
  const [photos, setPhotos] = useState<SiteVisitPhoto[]>([]);
  const [form, setForm] = useState({
    roof_type: "",
    building_type: "",
    roof_area_sqft: "",
    current_load_kw: "",
    proposed_capacity_kw: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    api.get<SiteVisit>(`/site-visits/${id}`).then((data) => {
      setVisit(data);
      setForm({
        roof_type: data.roof_type ?? "",
        building_type: data.building_type ?? "",
        roof_area_sqft: data.roof_area_sqft?.toString() ?? "",
        current_load_kw: data.current_load_kw?.toString() ?? "",
        proposed_capacity_kw: data.proposed_capacity_kw?.toString() ?? "",
        notes: data.notes ?? "",
      });
    });
    api.get<SiteVisitPhoto[]>(`/site-visits/${id}/photos`).then(setPhotos).catch(() => {});
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function buildPayload() {
    return {
      roof_type: form.roof_type || undefined,
      building_type: form.building_type || undefined,
      roof_area_sqft: form.roof_area_sqft ? Number(form.roof_area_sqft) : undefined,
      current_load_kw: form.current_load_kw ? Number(form.current_load_kw) : undefined,
      proposed_capacity_kw: form.proposed_capacity_kw ? Number(form.proposed_capacity_kw) : undefined,
      notes: form.notes || undefined,
    };
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/site-visits/${id}`, buildPayload());
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete() {
    if (!confirm("Mark this site visit as complete?")) return;
    await api.post(`/site-visits/${id}/complete`, buildPayload());
    load();
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const path = `${id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("site-visit-photos").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("site-visit-photos").getPublicUrl(path);
      await api.post(`/site-visits/${id}/photos`, { file_url: data.publicUrl });
      api.get<SiteVisitPhoto[]>(`/site-visits/${id}/photos`).then(setPhotos);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  if (!visit) {
    return (
      <>
        <Topbar title="Site Visit" />
        <main className="flex-1 p-6 text-sm text-slate-400">Loading…</main>
      </>
    );
  }

  return (
    <>
      <Topbar title={`Site Visit ${visit.visit_code}`} />
      <main className="flex-1 space-y-6 p-6">
        <div className="card flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <StatusBadge status={visit.status} />
            <span className="text-sm text-slate-500">{formatDateTime(visit.visit_date)}</span>
          </div>
          {visit.status !== "completed" && (
            <button type="button" className="btn-primary" onClick={handleComplete}>
              <CheckCircle2 className="h-4 w-4" /> Mark Complete
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="card grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-navy">Roof Type</label>
            <input
              className="input"
              value={form.roof_type}
              onChange={(e) => setForm({ ...form, roof_type: e.target.value })}
              placeholder="RCC / Metal Sheet / Tile"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-navy">Building Type</label>
            <input
              className="input"
              value={form.building_type}
              onChange={(e) => setForm({ ...form, building_type: e.target.value })}
              placeholder="Residential / Commercial"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-navy">Roof Area (sqft)</label>
            <input
              type="number"
              className="input"
              value={form.roof_area_sqft}
              onChange={(e) => setForm({ ...form, roof_area_sqft: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-navy">Current Load (kW)</label>
            <input
              type="number"
              step="0.1"
              className="input"
              value={form.current_load_kw}
              onChange={(e) => setForm({ ...form, current_load_kw: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-navy">Proposed Capacity (kW)</label>
            <input
              type="number"
              step="0.1"
              className="input"
              value={form.proposed_capacity_kw}
              onChange={(e) => setForm({ ...form, proposed_capacity_kw: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-navy">Notes</label>
            <textarea className="input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving…" : "Save Details"}
            </button>
          </div>
        </form>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-navy">Photos</h2>
            <label className="btn-secondary inline-flex cursor-pointer">
              <Upload className="h-4 w-4" /> {uploading ? "Uploading…" : "Upload Photo"}
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
          {photos.length === 0 ? (
            <p className="text-sm text-slate-400">No photos uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {photos.map((p) => (
                <a key={p.id} href={p.file_url} target="_blank" rel="noreferrer">
                  {/* Supabase Storage URLs are dynamic per-upload; plain <img> avoids next/image's static-domain config churn */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.file_url} alt="Site visit" className="h-28 w-full rounded-lg object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
