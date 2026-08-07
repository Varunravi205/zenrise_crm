from fastapi import APIRouter, Depends, HTTPException

from ..auth import CurrentUser, get_current_user
from ..core.crud import make_crud_router
from ..schemas.settings import (
    AppUser,
    AppUserUpdate,
    Company,
    CompanyUpdate,
    LookupItem,
    LookupItemCreate,
    Role,
    RoleCreate,
)
from ..supabase_client import supabase

router = APIRouter()


@router.get("/company", response_model=Company)
def get_company(_user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("companies").select("*").limit(1).maybe_single().execute()
    if not result or not result.data:
        raise HTTPException(404, "Company settings not found — run supabase/seed.sql")
    return result.data


@router.put("/company", response_model=Company)
def update_company(payload: CompanyUpdate, _user: CurrentUser = Depends(get_current_user)):
    existing = supabase.table("companies").select("id").limit(1).maybe_single().execute()
    if not existing or not existing.data:
        raise HTTPException(404, "Company settings not found — run supabase/seed.sql")
    data = payload.model_dump(exclude_none=True)
    result = supabase.table("companies").update(data).eq("id", existing.data["id"]).execute()
    return result.data[0]


@router.get("/roles", response_model=list[Role])
def list_roles(_user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("roles").select("*").order("name").execute()
    return result.data


@router.post("/roles", response_model=Role, status_code=201)
def create_role(payload: RoleCreate, _user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("roles").insert(payload.model_dump()).execute()
    if not result.data:
        raise HTTPException(400, "Failed to create role")
    return result.data[0]


@router.get("/users", response_model=list[AppUser])
def list_users(_user: CurrentUser = Depends(get_current_user)):
    result = supabase.table("app_users").select("*").order("name").execute()
    return result.data


@router.put("/users/{user_id}", response_model=AppUser)
def update_user(user_id: str, payload: AppUserUpdate, _user: CurrentUser = Depends(get_current_user)):
    """Admin edits a teammate's role/status. New users are created by
    signing up through Supabase Auth — a trigger inserts their app_users
    row automatically (see supabase/migrations/0001_init.sql)."""
    data = payload.model_dump(exclude_none=True)
    result = supabase.table("app_users").update(data).eq("id", user_id).execute()
    if not result.data:
        raise HTTPException(404, "User not found")
    return result.data[0]


router.include_router(
    make_crud_router(
        table="lead_sources",
        read_model=LookupItem,
        create_model=LookupItemCreate,
        update_model=LookupItemCreate,
    ),
    prefix="/lead-sources",
)
router.include_router(
    make_crud_router(
        table="districts",
        read_model=LookupItem,
        create_model=LookupItemCreate,
        update_model=LookupItemCreate,
    ),
    prefix="/districts",
)
