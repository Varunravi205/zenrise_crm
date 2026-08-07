# Zenrise Operations Suite

CRM/ERP for solar sales: leads → site visits → quotations → project execution.

## Architecture

```
Next.js (frontend)  --auth-->  Supabase Auth
       |                            ^
       | REST (bearer JWT)          | issues JWT
       v                            |
FastAPI (backend)  ---------------->|
       |
       | service-role key (bypasses RLS)
       v
Supabase Postgres + Storage
```

- **Supabase Auth** handles login. The frontend talks to it directly (via `@supabase/ssr`) to sign in and get a session/JWT — it never touches the database directly.
- **FastAPI** is the only thing that reads/writes the `public` schema. It verifies the Supabase JWT on every request, then uses the **service role key** to talk to Postgres.
- **Row Level Security is enabled on every table with zero policies** (see `supabase/migrations/0001_init.sql`) — so even a leaked anon/authenticated key can't touch app data directly. All data access is forced through the FastAPI API.
- **Supabase Storage** is used for file uploads (customer documents, site visit photos, generated quotation PDFs). Photos/documents upload directly from the browser to Storage (efficient, no round-trip through the API for file bytes); only the metadata row goes through FastAPI. Quotation PDFs are generated and uploaded by the backend itself.

If you'd rather have Next.js talk to Supabase directly for simple CRUD and reserve FastAPI for PDF/report generation only, that's a reasonable alternative — this scaffold picked "FastAPI does everything" for a single, consistent place to put business logic (lead numbering, stage workflows, PDF generation).

## File structure

```
ZENRISE/
├── frontend/                          Next.js 14 (App Router, TypeScript, Tailwind)
│   ├── app/
│   │   ├── login/page.tsx
│   │   ├── (dashboard)/layout.tsx     Sidebar shell wrapping every app page
│   │   ├── (dashboard)/dashboard/page.tsx
│   │   ├── (dashboard)/leads/page.tsx
│   │   ├── (dashboard)/leads/[id]/page.tsx
│   │   ├── (dashboard)/customers/page.tsx
│   │   ├── (dashboard)/customers/[id]/page.tsx
│   │   ├── (dashboard)/site-visits/page.tsx
│   │   ├── (dashboard)/site-visits/[id]/page.tsx
│   │   ├── (dashboard)/quotations/page.tsx
│   │   ├── (dashboard)/quotations/[id]/page.tsx
│   │   ├── (dashboard)/projects/page.tsx
│   │   ├── (dashboard)/projects/[id]/page.tsx
│   │   ├── (dashboard)/vendors/page.tsx
│   │   ├── (dashboard)/calendar/page.tsx
│   │   ├── (dashboard)/reports/page.tsx
│   │   ├── (dashboard)/settings/page.tsx
│   │   ├── layout.tsx, globals.css, page.tsx
│   │   └── (dashboard)/layout.tsx
│   ├── components/
│   │   ├── layout/Sidebar.tsx, Topbar.tsx
│   │   ├── ui/KpiCard.tsx, StatusBadge.tsx, DataTable.tsx, Modal.tsx
│   │   └── charts/FunnelChart.tsx, StageChart.tsx
│   ├── lib/
│   │   ├── supabase/client.ts, server.ts
│   │   ├── apiClient.ts               fetch wrapper -> FastAPI, attaches Supabase JWT
│   │   ├── types.ts, utils.ts
│   ├── middleware.ts                  redirects unauthenticated users to /login
│   ├── package.json, tailwind.config.ts, tsconfig.json, next.config.js
│   └── .env.local.example
│
├── backend/                           FastAPI (Python)
│   ├── app/
│   │   ├── main.py                    app + router registration + CORS
│   │   ├── config.py                  env settings
│   │   ├── supabase_client.py         service-role Supabase client
│   │   ├── auth.py                    JWT verification + role dependency
│   │   ├── core/crud.py               generic list/create/get/update/delete router factory
│   │   ├── schemas/                   Pydantic models (one file per entity group)
│   │   ├── routers/                   leads, customers, site_visits, quotations, projects,
│   │   │                              vendors, calendar, dashboard, reports, settings, auth_routes
│   │   └── services/
│   │       ├── numbering.py           LD-/VS-/QT-/PRJ- code generation
│   │       └── quotation_pdf.py       PDF generation + Storage upload
│   ├── requirements.txt
│   └── .env.example
│
└── supabase/
    ├── migrations/0001_init.sql       full schema: tables, enums, triggers, RLS
    ├── storage.sql                    storage buckets + policies
    └── seed.sql                       starter roles / lead sources / districts
```

## 1. Supabase setup

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor** and run, in order:
   1. `supabase/migrations/0001_init.sql` — creates every table, enum, trigger, and locks down RLS.
   2. `supabase/storage.sql` — creates the 3 storage buckets + their access policies.
   3. `supabase/seed.sql` — starter company row, roles, lead sources, districts (edit the values first if you want your own).
3. **Auth** → Providers: Email is enabled by default. For local development, under Auth → Settings you may want to turn off "Confirm email" so test signups work immediately.
4. Create your first user: Auth → Users → **Add user** (or sign up through the running app once it's live). The `handle_new_auth_user` trigger automatically creates a matching `app_users` row.
5. Make that user an Admin — in SQL Editor:
   ```sql
   update app_users
   set role_id = (select id from roles where name = 'Admin')
   where email = 'you@example.com';
   ```
6. Collect your keys from **Project Settings → API**:
   - `Project URL` and `anon public` key → frontend `.env.local`
   - `service_role` key → backend `.env` (never expose this to the browser)
   - **Project Settings → API → JWT Settings → JWT Secret** → backend `.env` (`SUPABASE_JWT_SECRET`) — this is what FastAPI uses to verify tokens issued by Supabase Auth.

## 2. Backend setup

Requires **Python 3.10+** (the code uses `X | None` style type hints).

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env
# fill in SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_JWT_SECRET
uvicorn app.main:app --reload --port 8000
```

API docs live at `http://localhost:8000/docs` once it's running.

## 3. Frontend setup

```bash
cd frontend
npm install
copy .env.local.example .env.local   # macOS/Linux: cp .env.local.example .env.local
# fill in NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Visit `http://localhost:3000` — you'll be redirected to `/login`.

## Notes & known limitations

- **Numbering** (`LD-2025-0001` style codes) is generated by reading the highest existing code for the year — fine for normal usage, but not safe under many concurrent creates. Move it into a Postgres sequence/function if that becomes a problem.
- **Vendor Performance** report is a placeholder (just lists vendors + rating) — there's no `project_vendors` join table yet, so it can't report per-project vendor stats. Add one if you need that.
- **Quotation PDFs** regenerate on every `GET /quotations/{id}/pdf` call rather than caching — fine for the traffic this kind of internal tool sees.
- Pages are client components that fetch from FastAPI on mount — simplest option given how interactive every screen is (filters, modals, inline actions). Server Components + `lib/supabase/server.ts` are there if you want to move any read-heavy page to SSR later.
