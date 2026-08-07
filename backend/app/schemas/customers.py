from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class CustomerCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    district_id: Optional[str] = None
    address: Optional[str] = None


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    district_id: Optional[str] = None
    address: Optional[str] = None


class Customer(BaseModel):
    id: str
    name: str
    phone: str
    email: Optional[str] = None
    district_id: Optional[str] = None
    address: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CustomerDocument(BaseModel):
    id: str
    customer_id: str
    file_name: str
    file_url: str
    uploaded_by: Optional[str] = None
    created_at: datetime


class CustomerDocumentCreate(BaseModel):
    file_name: str
    file_url: str
