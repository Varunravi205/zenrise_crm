from datetime import date

from ..supabase_client import supabase


def _financial_year_label(fy_start_month: int, today: date) -> str:
    year = today.year if today.month >= fy_start_month else today.year - 1
    return str(year)


def _get_company() -> dict:
    res = supabase.table("companies").select("*").limit(1).maybe_single().execute()
    return res.data or {}


def _next_code(table: str, code_column: str, prefix: str) -> str:
    """Generates PREFIX-YYYY-0001 style codes, scoped to the current
    financial year. Reads the highest existing code for the year and
    increments it. Fine for typical internal-tool traffic; if you expect
    many concurrent creates, move this into a Postgres function/sequence
    to avoid a duplicate-number race."""
    company = _get_company()
    year_label = _financial_year_label(company.get("financial_year_start_month", 4), date.today())
    like_pattern = f"{prefix}-{year_label}-%"

    res = (
        supabase.table(table)
        .select(code_column)
        .like(code_column, like_pattern)
        .order(code_column, desc=True)
        .limit(1)
        .execute()
    )

    last_seq = 0
    if res.data:
        last_seq = int(res.data[0][code_column].split("-")[-1])

    return f"{prefix}-{year_label}-{last_seq + 1:04d}"


def next_lead_code() -> str:
    return _next_code("leads", "lead_code", "LD")


def next_visit_code() -> str:
    return _next_code("site_visits", "visit_code", "VS")


def next_quotation_code() -> str:
    prefix = _get_company().get("quotation_prefix", "QT")
    return _next_code("quotations", "quotation_code", prefix)


def next_project_code() -> str:
    prefix = _get_company().get("project_prefix", "PRJ")
    return _next_code("projects", "project_code", prefix)
