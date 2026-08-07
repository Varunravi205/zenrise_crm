from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import CurrentUser, get_current_user
from ..schemas.calendar import CalendarEvent, CalendarEventCreate
from ..supabase_client import supabase

# Written by hand rather than via make_crud_router: the month-view needs a
# start/end range filter on the SAME "" list route, which the generic
# factory doesn't support.
router = APIRouter()


@router.get("", response_model=list[CalendarEvent])
def list_events(
    start: datetime | None = Query(None, description="Range start, inclusive"),
    end: datetime | None = Query(None, description="Range end, exclusive"),
    event_type: str | None = Query(None),
    _user: CurrentUser = Depends(get_current_user),
):
    query = supabase.table("calendar_events").select("*")
    if start:
        query = query.gte("event_date", start.isoformat())
    if end:
        query = query.lt("event_date", end.isoformat())
    if event_type:
        query = query.eq("event_type", event_type)
    result = query.order("event_date").execute()
    return result.data


@router.post("", response_model=CalendarEvent, status_code=201)
def create_event(payload: CalendarEventCreate, user: CurrentUser = Depends(get_current_user)):
    data = payload.model_dump(exclude_none=True)
    data["event_date"] = data["event_date"].isoformat()
    data["created_by"] = user.id
    result = supabase.table("calendar_events").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to create event")
    return result.data[0]


@router.get("/{event_id}", response_model=CalendarEvent)
def get_event(event_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("calendar_events").select("*").eq("id", event_id).maybe_single().execute()
    if not result or not result.data:
        raise HTTPException(404, "Event not found")
    return result.data


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: str, _user: CurrentUser = Depends(get_current_user)):
    supabase.table("calendar_events").delete().eq("id", event_id).execute()
    return None
