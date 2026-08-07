"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { Check, Circle, Loader2 } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/apiClient";
import { formatDateTime, titleCase } from "@/lib/utils";
import type { ActivityLogEntry, Project, ProjectActivity, ProjectStage, StageStatus } from "@/lib/types";

const NEXT_STATUS: Record<StageStatus, StageStatus> = {
  pending: "in_progress",
  in_progress: "completed",
  completed: "pending",
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [stages, setStages] = useState<ProjectStage[]>([]);
  const [timeline, setTimeline] = useState<ActivityLogEntry[]>([]);
  const [activities, setActivities] = useState<ProjectActivity[]>([]);
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    api.get<Project>(`/projects/${id}`).then(setProject);
    api.get<ProjectStage[]>(`/projects/${id}/stages`).then(setStages).catch(() => {});
    api.get<ActivityLogEntry[]>(`/projects/${id}/timeline`).then(setTimeline).catch(() => {});
    api.get<ProjectActivity[]>(`/projects/${id}/activity`).then(setActivities).catch(() => {});
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function advanceStage(stage: ProjectStage) {
    await api.put(`/projects/${id}/stages/${stage.id}`, { status: NEXT_STATUS[stage.status] });
    load();
  }

  async function handleAddActivity(e: FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    await api.post(`/projects/${id}/activity`, { description: note });
    setNote("");
    api.get<ProjectActivity[]>(`/projects/${id}/activity`).then(setActivities);
  }

  if (!project) {
    return (
      <>
        <Topbar title="Project" />
        <main className="flex-1 p-6 text-sm text-slate-400">Loading…</main>
      </>
    );
  }

  return (
    <>
      <Topbar title={project.project_code} />
      <main className="flex-1 space-y-6 p-6">
        <div className="card">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-slate-600 sm:grid-cols-4">
            <div>
              <dt className="text-slate-400">System Capacity</dt>
              <dd className="text-navy">{project.system_capacity_kw ? `${project.system_capacity_kw} kW` : "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card">
            <h2 className="mb-3 font-semibold text-navy">Progress</h2>
            <ul className="space-y-2">
              {stages.map((stage) => (
                <li key={stage.id}>
                  <button
                    type="button"
                    onClick={() => advanceStage(stage)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    {stage.status === "completed" && <Check className="h-4 w-4 text-success" />}
                    {stage.status === "in_progress" && <Loader2 className="h-4 w-4 text-warning" />}
                    {stage.status === "pending" && <Circle className="h-4 w-4 text-slate-300" />}
                    <span className={stage.status === "completed" ? "text-slate-400 line-through" : "text-navy"}>
                      {titleCase(stage.stage)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="mb-3 font-semibold text-navy">Activity</h2>
            <form onSubmit={handleAddActivity} className="mb-4 flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log an update…" className="input flex-1" />
              <button type="submit" className="btn-primary">
                Add
              </button>
            </form>
            <ul className="space-y-3">
              {activities.length === 0 && <li className="text-sm text-slate-400">No activity logged yet.</li>}
              {activities.map((a) => (
                <li key={a.id} className="text-sm">
                  <p className="text-navy">{a.description}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(a.created_at)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold text-navy">Timeline</h2>
          <ul className="space-y-3">
            {timeline.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
            {timeline.map((entry) => (
              <li key={entry.id} className="text-sm">
                <p className="text-navy">{entry.description ?? entry.action}</p>
                <p className="text-xs text-slate-400">{formatDateTime(entry.created_at)}</p>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
