from supabase import Client, create_client

from .config import settings

# Server-side client authenticated with the SERVICE ROLE key.
# This bypasses Row Level Security entirely — it must never be exposed
# to the frontend. All data access from Next.js goes through this API.
supabase: Client = create_client(settings.supabase_url, settings.supabase_service_role_key)
