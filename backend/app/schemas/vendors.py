from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class VendorCreate(BaseModel):
    name: str
    category: Optional[str] = None
    contact_name: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    rating: Optional[float] = None
    notes: Optional[str] = None


class VendorUpdate(VendorCreate):
    name: Optional[str] = None


class Vendor(BaseModel):
    id: str
    name: str
    category: Optional[str] = None
    contact_name: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    rating: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
