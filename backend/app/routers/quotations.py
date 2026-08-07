from fastapi import Depends, HTTPException

from ..auth import CurrentUser, get_current_user
from ..core.crud import log_activity, make_crud_router
from ..schemas.quotations import Quotation, QuotationCreate, QuotationItem
from ..services.numbering import next_quotation_code
from ..services.quotation_pdf import generate_quotation_pdf, upload_quotation_pdf
from ..supabase_client import supabase

router = make_crud_router(
    table="quotations",
    read_model=Quotation,
    create_model=None,  # custom create below (needs generated code + line items)
    update_model=None,  # quotations are revised, not edited in place
    filter_fields=["status", "customer_id", "lead_id"],
)


def _insert_items(quotation_id: str, items: list) -> None:
    payload = [
        {
            "quotation_id": quotation_id,
            "description": item.description,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "amount": round(item.quantity * item.unit_price, 2),
            "sort_order": idx,
        }
        for idx, item in enumerate(items)
    ]
    if payload:
        supabase.table("quotation_items").insert(payload).execute()


@router.post("", response_model=Quotation, status_code=201)
def create_quotation(payload: QuotationCreate, user: CurrentUser = Depends(get_current_user)):
    total = round(sum(item.quantity * item.unit_price for item in payload.items), 2)
    data = {
        "quotation_code": next_quotation_code(),
        "version": 1,
        "customer_id": payload.customer_id,
        "lead_id": payload.lead_id,
        "amount": total,
        "valid_until": payload.valid_until.isoformat() if payload.valid_until else None,
        "created_by": user.id,
    }
    result = supabase.table("quotations").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to create quotation")
    quotation = result.data[0]
    _insert_items(quotation["id"], payload.items)
    log_activity("quotation", quotation["id"], "created", f"{quotation['quotation_code']} v1 created", user.id)
    return quotation


@router.post("/{quotation_id}/revise", response_model=Quotation, status_code=201)
def revise_quotation(quotation_id: str, payload: QuotationCreate, user: CurrentUser = Depends(get_current_user)):
    existing = supabase.table("quotations").select("*").eq("id", quotation_id).maybe_single().execute()
    if not existing.data:
        raise HTTPException(404, "Quotation not found")
    prev = existing.data
    version = prev["version"] + 1
    total = round(sum(item.quantity * item.unit_price for item in payload.items), 2)

    data = {
        "quotation_code": prev["quotation_code"],
        "version": version,
        "customer_id": payload.customer_id or prev.get("customer_id"),
        "lead_id": payload.lead_id or prev.get("lead_id"),
        "amount": total,
        "status": "draft",
        "valid_until": payload.valid_until.isoformat() if payload.valid_until else None,
        "created_by": user.id,
    }
    result = supabase.table("quotations").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to revise quotation")
    quotation = result.data[0]
    _insert_items(quotation["id"], payload.items)
    log_activity(
        "quotation", quotation["id"], "revised", f"{prev['quotation_code']} v{version} created", user.id
    )
    return quotation


@router.post("/{quotation_id}/send", response_model=Quotation)
def send_quotation(quotation_id: str, user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("quotations").update({"status": "sent"}).eq("id", quotation_id).execute()
    if not result.data:
        raise HTTPException(404, "Quotation not found")
    log_activity("quotation", quotation_id, "sent", "Quotation sent to customer", user.id)
    return result.data[0]


@router.post("/{quotation_id}/accept", response_model=Quotation)
def accept_quotation(quotation_id: str, user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("quotations").update({"status": "accepted"}).eq("id", quotation_id).execute()
    if not result.data:
        raise HTTPException(404, "Quotation not found")
    log_activity("quotation", quotation_id, "accepted", "Quotation accepted", user.id)
    return result.data[0]


@router.post("/{quotation_id}/reject", response_model=Quotation)
def reject_quotation(quotation_id: str, user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("quotations").update({"status": "rejected"}).eq("id", quotation_id).execute()
    if not result.data:
        raise HTTPException(404, "Quotation not found")
    log_activity("quotation", quotation_id, "rejected", "Quotation rejected", user.id)
    return result.data[0]


@router.get("/{quotation_id}/items", response_model=list[QuotationItem])
def quotation_items(quotation_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("quotation_items")
        .select("*")
        .eq("quotation_id", quotation_id)
        .order("sort_order")
        .execute()
    )
    return result.data


@router.get("/{quotation_id}/history", response_model=list[Quotation])
def quotation_history(quotation_id: str, _user: CurrentUser = Depends(get_current_user)):
    current = supabase.table("quotations").select("quotation_code").eq("id", quotation_id).maybe_single().execute()
    if not current.data:
        raise HTTPException(404, "Quotation not found")
    result = (
        supabase.table("quotations")
        .select("*")
        .eq("quotation_code", current.data["quotation_code"])
        .order("version", desc=True)
        .execute()
    )
    return result.data


@router.get("/{quotation_id}/pdf", response_model=Quotation)
def get_quotation_pdf(quotation_id: str, _user: CurrentUser = Depends(get_current_user)):
    """(Re)generates the PDF and returns the quotation with `pdf_url` set —
    the frontend opens that URL directly."""
    quotation_res = supabase.table("quotations").select("*").eq("id", quotation_id).maybe_single().execute()
    if not quotation_res.data:
        raise HTTPException(404, "Quotation not found")
    quotation = quotation_res.data

    items_res = (
        supabase.table("quotation_items")
        .select("*")
        .eq("quotation_id", quotation_id)
        .order("sort_order")
        .execute()
    )
    customer = None
    if quotation.get("customer_id"):
        customer_res = (
            supabase.table("customers").select("*").eq("id", quotation["customer_id"]).maybe_single().execute()
        )
        customer = customer_res.data if customer_res else None
    company_res = supabase.table("companies").select("*").limit(1).maybe_single().execute()

    pdf_bytes = generate_quotation_pdf(quotation, items_res.data, customer, company_res.data if company_res else None)
    pdf_url = upload_quotation_pdf(quotation["quotation_code"], quotation["version"], pdf_bytes)

    result = supabase.table("quotations").update({"pdf_url": pdf_url}).eq("id", quotation_id).execute()
    return result.data[0]
