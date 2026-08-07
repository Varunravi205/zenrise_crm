import sys
from pathlib import Path

sys.path.insert(0, str(Path(r"c:/Users/User/OneDrive/Documents/GitHub/zenrise_crm/backend")))
import app.config as c

print(c.settings.supabase_url)
print(c.settings.supabase_service_role_key[:20])
print(c.settings.supabase_jwt_secret[:20])
