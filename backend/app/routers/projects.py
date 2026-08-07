from datetime import datetime, timezone

from fastapi import Depends, HTTPException

from ..auth import CurrentUser, get_current_user
from ..core.crud import log_activity, make_crud_router
from ..schemas.common import ActivityLogEntry
from ..schemas.projects import (
    Project,
    ProjectActivity,
    ProjectActivityCreate,
    ProjectCreate,
    ProjectStage,
    ProjectStageUpdate,
    ProjectUpdate,
)
from ..services.numbering import next_project_code
from ..supabase_client import supabase

router = make_crud_router(
    table="projects",
    read_model=Project,
    create_model=None,  # custom create below (needs generated project_code)
    update_model=ProjectUpdate,
    filter_fields=["coordinator_id", "engineer_id", "customer_id"],
)


@router.post("", response_model=Project, status_code=201)
def create_project(payload: ProjectCreate, user: CurrentUser = Depends(get_current_user)):
    data = payload.model_dump(exclude_none=True)
    data["project_code"] = next_project_code()
    data["created_by"] = user.id
    result = supabase.table("projects").insert(data).execute()
    if not result.data:
        raise HTTPException(400, "Failed to create project")
    project = result.data[0]
    log_activity("project", project["id"], "created", f"Project {project['project_code']} created", user.id)
    return project


@router.get("/{project_id}/stages", response_model=list[ProjectStage])
def list_stages(project_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("project_stages")
        .select("*")
        .eq("project_id", project_id)
        .order("sort_order")
        .execute()
    )
    return result.data


@router.put("/{project_id}/stages/{stage_id}", response_model=ProjectStage)
def update_stage(
    project_id: str,
    stage_id: str,
    payload: ProjectStageUpdate,
    user: CurrentUser = Depends(get_current_user),
):
    data = {
        "status": payload.status,
        "completed_at": datetime.now(timezone.utc).isoformat() if payload.status == "completed" else None,
    }
    result = (
        supabase.table("project_stages")
        .update(data)
        .eq("id", stage_id)
        .eq("project_id", project_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(404, "Stage not found")
    log_activity("project", project_id, "stage_updated", f"Stage set to {payload.status}", user.id)
    return result.data[0]


@router.get("/{project_id}/activity", response_model=list[ProjectActivity])
def list_project_activity(project_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("project_activities")
        .select("*")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("/{project_id}/activity", response_model=ProjectActivity, status_code=201)
def add_project_activity(
    project_id: str, payload: ProjectActivityCreate, user: CurrentUser = Depends(get_current_user)
):
    result = (
        supabase.table("project_activities")
        .insert({"project_id": project_id, "description": payload.description, "created_by": user.id})
        .execute()
    )
    return result.data[0]


@router.get("/{project_id}/timeline", response_model=list[ActivityLogEntry])
def project_timeline(project_id: str, _user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("activity_log")
        .select("*")
        .eq("entity_type", "project")
        .eq("entity_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data
