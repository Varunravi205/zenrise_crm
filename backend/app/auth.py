import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from .config import settings
from .supabase_client import supabase


def decode_supabase_token(token: str) -> dict:
    """Decode a Supabase access token supporting both HS256 and RS256-based JWTs."""
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg", "HS256")

    if algorithm == "HS256":
        return jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )

    if algorithm in {"RS256", "ES256"}:
        jwks_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        signing_key = jwt.PyJWKClient(jwks_url).get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=[algorithm],
            audience="authenticated",
        )

    raise jwt.InvalidAlgorithmError(f"Unsupported algorithm: {algorithm}")

bearer_scheme = HTTPBearer(auto_error=False)


class CurrentUser(BaseModel):
    id: str
    email: str | None = None
    name: str | None = None
    role: str | None = None


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentUser:
    """Verify the Supabase-issued JWT sent by the Next.js frontend and
    load the matching app_users profile (including role name)."""
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing authorization token")

    try:
        payload = decode_supabase_token(credentials.credentials)
    except jwt.PyJWTError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, f"Invalid token: {exc}") from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token missing subject")

    profile_res = (
        supabase.table("app_users")
        .select("id, name, email, status, roles(name)")
        .eq("id", user_id)
        .maybe_single()
        .execute()
    )
    profile = profile_res.data if profile_res else None

    if profile and profile.get("status") == "inactive":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account deactivated")

    role_name = None
    if profile and profile.get("roles"):
        role_name = profile["roles"].get("name")

    return CurrentUser(
        id=user_id,
        email=(profile or {}).get("email", payload.get("email")),
        name=(profile or {}).get("name"),
        role=role_name,
    )


def require_role(*allowed_roles: str):
    """Dependency factory: restrict an endpoint to specific role names.
    Usage: Depends(require_role("Admin", "Coordinator"))"""

    def checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if allowed_roles and user.role not in allowed_roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")
        return user

    return checker
