from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import (
    auth_routes,
    calendar,
    customers,
    dashboard,
    leads,
    projects,
    quotations,
    reports,
    settings as settings_router,
    site_visits,
    vendors,
)

app = FastAPI(title="Zenrise Operations Suite API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router, prefix="/api/auth", tags=["auth"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(leads.router, prefix="/api/leads", tags=["leads"])
app.include_router(customers.router, prefix="/api/customers", tags=["customers"])
app.include_router(site_visits.router, prefix="/api/site-visits", tags=["site-visits"])
app.include_router(quotations.router, prefix="/api/quotations", tags=["quotations"])
app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(vendors.router, prefix="/api/vendors", tags=["vendors"])
app.include_router(calendar.router, prefix="/api/calendar", tags=["calendar"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
app.include_router(settings_router.router, prefix="/api/settings", tags=["settings"])


@app.get("/api/health")
def health_check():
    return {"status": "ok", "env": settings.app_env}
