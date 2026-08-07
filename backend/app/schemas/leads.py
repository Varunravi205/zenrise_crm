from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class LeadCreate(BaseModel):
    customer_name: str
    phone: str
    email: Optional[str] = None
    interest_kw: Optional[float] = None
    source_id: Optional[str] = None
    district_id: Optional[str] = None
    assigned_to: Optional[str] = None
    next_followup_date: Optional[date] = None
    notes: Optional[str] = None


class LeadUpdate(BaseModel):
    customer_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    interest_kw: Optional[float] = None
    source_id: Optional[str] = None
    district_id: Optional[str] = None
    assigned_to: Optional[str] = None
    status: Optional[str] = None
    next_followup_date: Optional[date] = None
    notes: Optional[str] = None


class Lead(BaseModel):
    id: str
    lead_code: str
    customer_name: str
    phone: str
    email: Optional[str] = None
    interest_kw: Optional[float] = None
    source_id: Optional[str] = None
    district_id: Optional[str] = None
    assigned_to: Optional[str] = None
    status: str
    next_followup_date: Optional[date] = None
    notes: Optional[str] = None
    customer_id: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LeadAssign(BaseModel):
    assigned_to: str


class LeadScheduleVisit(BaseModel):
    visit_date: datetime
    engineer_id: Optional[str] = None
    notes: Optional[str] = None
