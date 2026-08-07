from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class Company(BaseModel):
    id: str
    name: str
    logo_url: Optional[str] = None
    quotation_prefix: str
    project_prefix: str
    financial_year_start_month: int
    created_at: datetime
    updated_at: datetime


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    quotation_prefix: Optional[str] = None
    project_prefix: Optional[str] = None
    financial_year_start_month: Optional[int] = None


class Role(BaseModel):
    id: str
    name: str
    permissions: dict
    created_at: datetime


class RoleCreate(BaseModel):
    name: str
    permissions: dict = {}


class AppUser(BaseModel):
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    role_id: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime


class AppUserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    role_id: Optional[str] = None
    status: Optional[str] = None


class LookupItem(BaseModel):
    id: str
    name: str
    created_at: datetime


class LookupItemCreate(BaseModel):
    name: str
