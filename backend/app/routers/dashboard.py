from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query

from ..auth import CurrentUser, get_current_user
from ..supabase_client import supabase

router = APIRouter()


@router.get("/summary")
def dashboard_summary(_user: CurrentUser = Depends(get_current_user)):
    today = date.today()
    month_start = today.replace(day=1).isoformat()

    new_leads = supabase.table("leads").select("id", count="exact").gte("created_at", month_start).execute()
    active_projects = supabase.table("projects").select("id", count="exact").execute()
    accepted = supabase.table("quotations").select("amount").eq("status", "accepted").execute()
    revenue = sum(row["amount"] for row in (accepted.data or []))
    followups_due = (
        supabase.table("leads")
        .select("id", count="exact")
        .lte("next_followup_date", today.isoformat())
        .execute()
    )

    return {
        "new_leads": new_leads.count or 0,
        "active_projects": active_projects.count or 0,
        "revenue": revenue,
        "followups_due": followups_due.count or 0,
    }


@router.get("/funnel")
def lead_funnel(_user: CurrentUser = Depends(get_current_user)):
    """Counts of leads per pipeline stage, for the Lead Conversion Funnel chart."""
    result = supabase.table("leads").select("status").execute()
    counts = {"new": 0, "contacted": 0, "site_visit_scheduled": 0, "quoted": 0, "won": 0, "lost": 0}
    for row in result.data or []:
        counts[row["status"]] = counts.get(row["status"], 0) + 1
    return counts


@router.get("/stage-chart")
def project_stage_chart(_user: CurrentUser = Depends(get_current_user)):
    """Pending/in-progress/completed counts per project stage, for the Project Stage chart."""
    result = supabase.table("project_stages").select("stage, status").execute()
    chart: dict[str, dict[str, int]] = {}
    for row in result.data or []:
        stage = row["stage"]
        chart.setdefault(stage, {"pending": 0, "in_progress": 0, "completed": 0})
        chart[stage][row["status"]] += 1
    return chart


@router.get("/site-visits/today")
def todays_site_visits(_user: CurrentUser = Depends(get_current_user)):
    today = date.today()
    start = datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc)
    end = start + timedelta(days=1)
    result = (
        supabase.table("site_visits")
        .select("*")
        .gte("visit_date", start.isoformat())
        .lt("visit_date", end.isoformat())
        .order("visit_date")
        .execute()
    )
    return result.data


@router.get("/followups/upcoming")
def upcoming_followups(_user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("leads")
        .select("*")
        .gte("next_followup_date", date.today().isoformat())
        .order("next_followup_date")
        .limit(20)
        .execute()
    )
    return result.data


@router.get("/activities/recent")
def recent_activities(limit: int = Query(20, le=100), _user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("activity_log").select("*").order("created_at", desc=True).limit(limit).execute()
    return result.data
