from fastapi import APIRouter, Depends, HTTPException

from ..auth import CurrentUser, get_current_user
from ..core.crud import log_activity, make_crud_router
from ..schemas.common import ActivityLogEntry, FollowUp, FollowUpCreate, Note, NoteCreate
from ..schemas.leads import Lead, LeadAssign, LeadCreate, LeadScheduleVisit, LeadUpdate
from ..schemas.quotations import Quotation
from ..schemas.site_visits import SiteVisit
from ..services.numbering import next_lead_code, next_visit_code
from ..supabase_client import supabase

router = make_crud_router(
    table="leads",
    read_model=Lead,
    create_model=None,  # custom create below (needs generated lead_code)
    update_model=LeadUpdate,
    search_fields=["customer_name", "phone", "lead_code"],
    filter_fields=["status", "source_id", "assigned_to", "district_id"],
)


@router.post("", response_model=Lead, status_code=201)
def create_lead(payload: LeadCreate, user: CurrentUser = Depends(get_current_user)):
    data = payload.model_dump(exclude_none=True)
    data["lead_code"] = next_lead_code()
    data["created_by"] = user.id
    result = supabase.table("leads").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to create lead")
    lead = result.data[0]
    log_activity("lead", lead["id"], "created", f"Lead {lead['lead_code']} created", user.id)
    return lead


@router.post("/{lead_id}/assign", response_model=Lead)
def assign_lead(lead_id: str, payload: LeadAssign, user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("leads").update({"assigned_to": payload.assigned_to}).eq("id", lead_id).execute()
    if not result.data:
        raise HTTPException(404, "Lead not found")
    log_activity("lead", lead_id, "assigned", f"Assigned to user {payload.assigned_to}", user.id)
    return result.data[0]


@router.post("/{lead_id}/schedule-visit", response_model=SiteVisit, status_code=201)
def schedule_visit(lead_id: str, payload: LeadScheduleVisit, user: CurrentUser = Depends(get_current_user)):
    lead_res = supabase.table("leads").select("*").eq("id", lead_id).maybe_single().execute()
    if not lead_res.data:
        raise HTTPException(404, "Lead not found")
    lead = lead_res.data

    visit_data = {
        "visit_code": next_visit_code(),
        "customer_id": lead.get("customer_id"),
        "lead_id": lead_id,
        "engineer_id": payload.engineer_id,
        "visit_date": payload.visit_date.isoformat(),
        "notes": payload.notes,
        "created_by": user.id,
    }
    visit_result = supabase.table("site_visits").insert(visit_data).execute()
    if not visit_result.data:
        raise HTTPException(400, "Failed to schedule visit")
    visit = visit_result.data[0]

    supabase.table("leads").update({"status": "site_visit_scheduled"}).eq("id", lead_id).execute()
    supabase.table("calendar_events").insert(
        {
            "title": f"Site Visit — {lead['customer_name']}",
            "event_type": "site_visit",
            "event_date": payload.visit_date.isoformat(),
            "related_lead_id": lead_id,
            "related_site_visit_id": visit["id"],
            "created_by": user.id,
        }
    ).execute()
    log_activity("lead", lead_id, "site_visit_scheduled", f"Visit {visit['visit_code']} scheduled", user.id)
    return visit


@router.post("/{lead_id}/convert-to-won", response_model=Lead)
def convert_to_won(lead_id: str, user: CurrentUser = Depends(get_current_user)):
    lead_res = supabase.table("leads").select("*").eq("id", lead_id).maybe_single().execute()
    if not lead_res.data:
        raise HTTPException(404, "Lead not found")
    lead = lead_res.data

    customer_id = lead.get("customer_id")
    if not customer_id:
        customer_data = {
            "name": lead["customer_name"],
            "phone": lead["phone"],
            "email": lead.get("email"),
            "district_id": lead.get("district_id"),
        }
        customer_result = supabase.table("customers").insert(customer_data).execute()
        if not customer_result.data:
            raise HTTPException(400, "Failed to create customer from lead")
        customer_id = customer_result.data[0]["id"]

    update_result = (
        supabase.table("leads")
        .update({"status": "won", "customer_id": customer_id})
        .eq("id", lead_id)
        .execute()
    )
    if not update_result.data:
        raise HTTPException(404, "Lead not found")
    log_activity("lead", lead_id, "won", "Lead converted to customer", user.id)
    return update_result.data[0]


@router.get("/{lead_id}/timeline", response_model=list[ActivityLogEntry])
def lead_timeline(lead_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("activity_log")
        .select("*")
        .eq("entity_type", "lead")
        .eq("entity_id", lead_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.get("/{lead_id}/notes", response_model=list[Note])
def lead_notes(lead_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("notes").select("*").eq("lead_id", lead_id).order("created_at", desc=True).execute()
    )
    return result.data


@router.post("/{lead_id}/notes", response_model=Note, status_code=201)
def add_lead_note(lead_id: str, payload: NoteCreate, user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("notes")
        .insert({"lead_id": lead_id, "body": payload.body, "created_by": user.id})
        .execute()
    )
    return result.data[0]


@router.get("/{lead_id}/followups", response_model=list[FollowUp])
def lead_followups(lead_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("follow_ups")
        .select("*")
        .eq("lead_id", lead_id)
        .order("followup_date", desc=True)
        .execute()
    )
    return result.data


@router.post("/{lead_id}/followups", response_model=FollowUp, status_code=201)
def add_lead_followup(lead_id: str, payload: FollowUpCreate, user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("follow_ups")
        .insert(
            {
                "lead_id": lead_id,
                "followup_date": payload.followup_date,
                "notes": payload.notes,
                "created_by": user.id,
            }
        )
        .execute()
    )
    supabase.table("leads").update({"next_followup_date": payload.followup_date}).eq("id", lead_id).execute()
    return result.data[0]


@router.get("/{lead_id}/quotations", response_model=list[Quotation])
def lead_quotations(lead_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("quotations")
        .select("*")
        .eq("lead_id", lead_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data
