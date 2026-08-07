from fastapi import Depends, HTTPException

from ..auth import CurrentUser, get_current_user
from ..core.crud import log_activity, make_crud_router
from ..schemas.site_visits import (
    SiteVisit,
    SiteVisitComplete,
    SiteVisitCreate,
    SiteVisitPhoto,
    SiteVisitPhotoCreate,
    SiteVisitUpdate,
)
from ..services.numbering import next_visit_code
from ..supabase_client import supabase

router = make_crud_router(
    table="site_visits",
    read_model=SiteVisit,
    create_model=None,  # custom create below (needs generated visit_code)
    update_model=SiteVisitUpdate,
    order_by="visit_date",
    filter_fields=["status", "engineer_id", "customer_id"],
)


@router.post("", response_model=SiteVisit, status_code=201)
def create_site_visit(payload: SiteVisitCreate, user: CurrentUser = Depends(get_current_user)):
    data = payload.model_dump(exclude_none=True)
    data["visit_date"] = data["visit_date"].isoformat()
    data["visit_code"] = next_visit_code()
    data["created_by"] = user.id
    result = supabase.table("site_visits").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to schedule visit")
    visit = result.data[0]
    log_activity("site_visit", visit["id"], "scheduled", f"Visit {visit['visit_code']} scheduled", user.id)
    return visit


@router.post("/{visit_id}/complete", response_model=SiteVisit)
def complete_site_visit(visit_id: str, payload: SiteVisitComplete, user: CurrentUser = Depends(get_current_user)):
    data = payload.model_dump(exclude_none=True)
    data["status"] = "completed"
    result = supabase.table("site_visits").update(data).eq("id", visit_id).execute()
    if not result.data:
        raise HTTPException(404, "Site visit not found")
    log_activity("site_visit", visit_id, "completed", "Site visit marked complete", user.id)
    return result.data[0]


@router.get("/{visit_id}/photos", response_model=list[SiteVisitPhoto])
def list_site_visit_photos(visit_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("site_visit_photos").select("*").eq("site_visit_id", visit_id).execute()
    return result.data


@router.post("/{visit_id}/photos", response_model=SiteVisitPhoto, status_code=201)
def add_site_visit_photo(
    visit_id: str, payload: SiteVisitPhotoCreate, _user: CurrentUser = Depends(get_current_user)
):
    result = (
        supabase.table("site_visit_photos")
        .insert({"site_visit_id": visit_id, "file_url": payload.file_url})
        .execute()
    )
    return result.data[0]
