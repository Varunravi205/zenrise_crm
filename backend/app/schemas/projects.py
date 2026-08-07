from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ProjectCreate(BaseModel):
    customer_id: str
    quotation_id: Optional[str] = None
    system_capacity_kw: Optional[float] = None
    coordinator_id: Optional[str] = None
    engineer_id: Optional[str] = None


class ProjectUpdate(BaseModel):
    system_capacity_kw: Optional[float] = None
    coordinator_id: Optional[str] = None
    engineer_id: Optional[str] = None


class Project(BaseModel):
    id: str
    project_code: str
    customer_id: Optional[str] = None
    quotation_id: Optional[str] = None
    system_capacity_kw: Optional[float] = None
    coordinator_id: Optional[str] = None
    engineer_id: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ProjectStage(BaseModel):
    id: str
    project_id: str
    stage: str
    status: str
    sort_order: int
    completed_at: Optional[datetime] = None


class ProjectStageUpdate(BaseModel):
    status: str


class ProjectActivity(BaseModel):
    id: str
    project_id: str
    description: str
    created_by: Optional[str] = None
    created_at: datetime


class ProjectActivityCreate(BaseModel):
    description: str
