from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SiteVisitCreate(BaseModel):
    customer_id: Optional[str] = None
    lead_id: Optional[str] = None
    engineer_id: Optional[str] = None
    visit_date: datetime
    notes: Optional[str] = None


class SiteVisitUpdate(BaseModel):
    engineer_id: Optional[str] = None
    visit_date: Optional[datetime] = None
    status: Optional[str] = None
    roof_type: Optional[str] = None
    building_type: Optional[str] = None
    roof_area_sqft: Optional[float] = None
    current_load_kw: Optional[float] = None
    proposed_capacity_kw: Optional[float] = None
    notes: Optional[str] = None


class SiteVisit(BaseModel):
    id: str
    visit_code: str
    customer_id: Optional[str] = None
    lead_id: Optional[str] = None
    engineer_id: Optional[str] = None
    visit_date: datetime
    status: str
    roof_type: Optional[str] = None
    building_type: Optional[str] = None
    roof_area_sqft: Optional[float] = None
    current_load_kw: Optional[float] = None
    proposed_capacity_kw: Optional[float] = None
    notes: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SiteVisitComplete(BaseModel):
    roof_type: Optional[str] = None
    building_type: Optional[str] = None
    roof_area_sqft: Optional[float] = None
    current_load_kw: Optional[float] = None
    proposed_capacity_kw: Optional[float] = None
    notes: Optional[str] = None


class SiteVisitPhoto(BaseModel):
    id: str
    site_visit_id: str
    file_url: str
    created_at: datetime


class SiteVisitPhotoCreate(BaseModel):
    file_url: str
