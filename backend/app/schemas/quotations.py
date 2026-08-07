from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class QuotationItemInput(BaseModel):
    description: str
    quantity: float = 1
    unit_price: float


class QuotationItem(QuotationItemInput):
    id: str
    quotation_id: str
    amount: float
    sort_order: int = 0


class QuotationCreate(BaseModel):
    customer_id: Optional[str] = None
    lead_id: Optional[str] = None
    valid_until: Optional[date] = None
    items: list[QuotationItemInput]


class Quotation(BaseModel):
    id: str
    quotation_code: str
    version: int
    customer_id: Optional[str] = None
    lead_id: Optional[str] = None
    amount: float
    status: str
    valid_until: Optional[date] = None
    pdf_url: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
