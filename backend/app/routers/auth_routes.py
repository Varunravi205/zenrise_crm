from fastapi import APIRouter, Depends

from ..auth import CurrentUser, get_current_user

router = APIRouter()


@router.get("/me", response_model=CurrentUser)
def get_me(user: CurrentUser = Depends(get_current_user)):
    """The frontend calls this right after Supabase login to get the
    profile + role name used to render the sidebar / gate actions."""
    return user
