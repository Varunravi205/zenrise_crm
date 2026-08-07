from fastapi import Depends

from ..auth import CurrentUser, get_current_user
from ..core.crud import make_crud_router
from ..schemas.common import ActivityLogEntry
from ..schemas.customers import Customer, CustomerCreate, CustomerDocument, CustomerDocumentCreate, CustomerUpdate
from ..schemas.projects import Project
from ..schemas.quotations import Quotation
from ..schemas.site_visits import SiteVisit
from ..supabase_client import supabase

router = make_crud_router(
    table="customers",
    read_model=Customer,
    create_model=CustomerCreate,
    update_model=CustomerUpdate,
    search_fields=["name", "phone", "email"],
    filter_fields=["district_id"],
)


@router.get("/{customer_id}/projects", response_model=list[Project])
def customer_projects(customer_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("projects").select("*").eq("customer_id", customer_id).execute()
    return result.data


@router.get("/{customer_id}/quotations", response_model=list[Quotation])
def customer_quotations(customer_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("quotations")
        .select("*")
        .eq("customer_id", customer_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.get("/{customer_id}/site-visits", response_model=list[SiteVisit])
def customer_site_visits(customer_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("site_visits")
        .select("*")
        .eq("customer_id", customer_id)
        .order("visit_date", desc=True)
        .execute()
    )
    return result.data


@router.get("/{customer_id}/documents", response_model=list[CustomerDocument])
def customer_documents(customer_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("customer_documents")
        .select("*")
        .eq("customer_id", customer_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("/{customer_id}/documents", response_model=CustomerDocument, status_code=201)
def add_customer_document(
    customer_id: str, payload: CustomerDocumentCreate, user: CurrentUser = Depends(get_current_user)
):
    result = (
        supabase.table("customer_documents")
        .insert(
            {
                "customer_id": customer_id,
                "file_name": payload.file_name,
                "file_url": payload.file_url,
                "uploaded_by": user.id,
            }
        )
        .execute()
    )
    return result.data[0]


@router.get("/{customer_id}/timeline", response_model=list[ActivityLogEntry])
def customer_timeline(customer_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("activity_log")
        .select("*")
        .eq("entity_type", "customer")
        .eq("entity_id", customer_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data
