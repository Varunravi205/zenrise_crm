from typing import Optional, Sequence, Type

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel

from ..auth import CurrentUser, get_current_user
from ..supabase_client import supabase


def make_crud_router(
    *,
    table: str,
    read_model: Type[BaseModel],
    create_model: Optional[Type[BaseModel]] = None,
    update_model: Optional[Type[BaseModel]] = None,
    select: str = "*",
    order_by: str = "created_at",
    order_desc: bool = True,
    search_fields: Sequence[str] = (),
    filter_fields: Sequence[str] = (),
) -> APIRouter:
    """Builds a standard list/create/get/update/delete router backed by a
    single Supabase table. Entity routers include this and then add any
    entity-specific actions (e.g. assign, convert-to-won) on top.

    `filter_fields` are accepted as plain extra query params on the list
    endpoint, e.g. GET /leads?status=won&assigned_to=<uuid>.
    """

    router = APIRouter()

    @router.get("", response_model=list[read_model])
    def list_items(
        request: Request,
        limit: int = Query(50, le=200),
        offset: int = Query(0, ge=0),
        search: Optional[str] = Query(None),
        _user: CurrentUser = Depends(get_current_user),
    ):
        query = supabase.table(table).select(select)

        if search and search_fields:
            or_clause = ",".join(f"{field}.ilike.%{search}%" for field in search_fields)
            query = query.or_(or_clause)

        for field in filter_fields:
            value = request.query_params.get(field)
            if value:
                query = query.eq(field, value)

        query = query.order(order_by, desc=order_desc).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data

    if create_model:

        @router.post("", response_model=read_model, status_code=201)
        def create_item(payload: create_model, _user: CurrentUser = Depends(get_current_user)):
            data = payload.model_dump(exclude_none=True)
            result = supabase.table(table).insert(data).execute()
            if not result.data:
                raise HTTPException(400, f"Failed to create {table}")
            return result.data[0]

    @router.get("/{item_id}", response_model=read_model)
    def get_item(item_id: str, _user: CurrentUser = Depends(get_current_user)):
        result = supabase.table(table).select(select).eq("id", item_id).maybe_single().execute()
        if not result or not result.data:
            raise HTTPException(404, f"{table} {item_id} not found")
        return result.data

    if update_model:

        @router.put("/{item_id}", response_model=read_model)
        def update_item(
            item_id: str, payload: update_model, _user: CurrentUser = Depends(get_current_user)
        ):
            data = payload.model_dump(exclude_none=True)
            result = supabase.table(table).update(data).eq("id", item_id).execute()
            if not result.data:
                raise HTTPException(404, f"{table} {item_id} not found")
            return result.data[0]

    @router.delete("/{item_id}", status_code=204)
    def delete_item(item_id: str, _user: CurrentUser = Depends(get_current_user)):
        supabase.table(table).delete().eq("id", item_id).execute()
        return None

    return router


def log_activity(entity_type: str, entity_id: str, action: str, description: str, actor_id: str | None):
    supabase.table("activity_log").insert(
        {
            "entity_type": entity_type,
            "entity_id": entity_id,
            "action": action,
            "description": description,
            "actor_id": actor_id,
        }
    ).execute()
