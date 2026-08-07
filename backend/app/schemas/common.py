from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class Note(BaseModel):
    id: str
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    body: str
    created_by: Optional[str] = None
    created_at: datetime


class NoteCreate(BaseModel):
    body: str


class FollowUp(BaseModel):
    id: str
    lead_id: str
    followup_date: str
    notes: Optional[str] = None
    is_done: bool
    created_by: Optional[str] = None
    created_at: datetime


class FollowUpCreate(BaseModel):
    followup_date: str
    notes: Optional[str] = None


class ActivityLogEntry(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    action: str
    description: Optional[str] = None
    actor_id: Optional[str] = None
    created_at: datetime
