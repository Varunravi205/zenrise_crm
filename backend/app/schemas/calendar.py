from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class CalendarEventCreate(BaseModel):
    title: str
    event_type: str = "other"
    event_date: datetime
    related_lead_id: Optional[str] = None
    related_project_id: Optional[str] = None
    related_site_visit_id: Optional[str] = None


class CalendarEvent(BaseModel):
    id: str
    title: str
    event_type: str
    event_date: datetime
    related_lead_id: Optional[str] = None
    related_project_id: Optional[str] = None
    related_site_visit_id: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
