import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse

from ..auth import CurrentUser, get_current_user
from ..supabase_client import supabase

router = APIRouter()


def _date_filtered(table: str, date_column: str, start: date | None, end: date | None, select: str = "*"):
    query = supabase.table(table).select(select)
    if start:
        query = query.gte(date_column, start.isoformat())
    if end:
        query = query.lte(date_column, end.isoformat())
    return query


@router.get("/lead-conversion")
def lead_conversion_report(
    start: date | None = Query(None),
    end: date | None = Query(None),
    district_id: str | None = Query(None),
    _user: CurrentUser = Depends(get_current_user),
):
    query = _date_filtered("leads", "created_at", start, end, select="status, district_id")
    if district_id:
        query = query.eq("district_id", district_id)
    result = query.execute()

    counts = {"new": 0, "contacted": 0, "site_visit_scheduled": 0, "quoted": 0, "won": 0, "lost": 0}
    for row in result.data or []:
        counts[row["status"]] = counts.get(row["status"], 0) + 1
    total = sum(counts.values())
    return {
        "by_status": counts,
        "total_leads": total,
        "won": counts["won"],
        "conversion_rate": round(counts["won"] / total * 100, 1) if total else 0,
    }


@router.get("/revenue")
def revenue_report(
    start: date | None = Query(None),
    end: date | None = Query(None),
    _user: CurrentUser = Depends(get_current_user),
):
    result = _date_filtered("quotations", "created_at", start, end, select="amount, status").execute()
    rows = result.data or []
    return {
        "total_quoted": sum(r["amount"] for r in rows),
        "total_accepted": sum(r["amount"] for r in rows if r["status"] == "accepted"),
        "count": len(rows),
    }


@router.get("/sales-performance")
def sales_performance_report(
    start: date | None = Query(None),
    end: date | None = Query(None),
    _user: CurrentUser = Depends(get_current_user),
):
    result = _date_filtered("leads", "created_at", start, end, select="assigned_to, status").execute()
    performance: dict[str, dict[str, int]] = {}
    for row in result.data or []:
        key = row["assigned_to"] or "unassigned"
        performance.setdefault(key, {"total": 0, "won": 0})
        performance[key]["total"] += 1
        if row["status"] == "won":
            performance[key]["won"] += 1
    return performance


@router.get("/vendor-performance")
def vendor_performance_report(_user: CurrentUser = Depends(get_current_user)):
    """Vendor <-> project linkage isn't modeled yet — add a project_vendors
    join table if you need per-project vendor stats."""
    result = supabase.table("vendors").select("id, name, category, rating").order("rating", desc=True).execute()
    return result.data


@router.get("/project-status")
def project_status_report(_user: CurrentUser = Depends(get_current_user)):
    projects = supabase.table("projects").select("id, project_code").execute().data or []
    stages = supabase.table("project_stages").select("project_id, stage, status").execute().data or []

    by_project: dict[str, list[dict]] = {}
    for stage in stages:
        by_project.setdefault(stage["project_id"], []).append(stage)

    return [
        {
            "project_code": project["project_code"],
            "stages_completed": sum(1 for s in by_project.get(project["id"], []) if s["status"] == "completed"),
            "stages_total": len(by_project.get(project["id"], [])),
        }
        for project in projects
    ]


@router.get("/export/{report_name}")
def export_csv(report_name: str, _user: CurrentUser = Depends(get_current_user)):
    handlers = {
        "leads": "leads",
        "quotations": "quotations",
        "projects": "projects",
        "vendors": "vendors",
        "customers": "customers",
        "site-visits": "site_visits",
    }
    table = handlers.get(report_name)
    if not table:
        raise HTTPException(404, f"Unknown report '{report_name}'. Choose from {list(handlers)}")

    rows = supabase.table(table).select("*").execute().data or []
    buffer = io.StringIO()
    if rows:
        writer = csv.DictWriter(buffer, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    buffer.seek(0)

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={report_name}.csv"},
    )
