import io

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from ..supabase_client import supabase


def generate_quotation_pdf(quotation: dict, items: list[dict], customer: dict | None, company: dict | None) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    _, height = A4

    company_name = (company or {}).get("name", "Zenrise")
    c.setFont("Helvetica-Bold", 16)
    c.drawString(20 * mm, height - 20 * mm, company_name)
    c.setFont("Helvetica", 10)
    c.drawString(20 * mm, height - 27 * mm, "Solar Quotation")

    c.setFont("Helvetica-Bold", 12)
    c.drawString(20 * mm, height - 40 * mm, f"{quotation['quotation_code']} (v{quotation['version']})")
    c.setFont("Helvetica", 10)
    if customer:
        c.drawString(20 * mm, height - 47 * mm, f"Customer: {customer.get('name', '')}")
        c.drawString(20 * mm, height - 52 * mm, f"Phone: {customer.get('phone', '')}")

    y = height - 65 * mm
    c.setFont("Helvetica-Bold", 10)
    c.drawString(20 * mm, y, "Description")
    c.drawString(120 * mm, y, "Qty")
    c.drawString(140 * mm, y, "Unit Price")
    c.drawString(170 * mm, y, "Amount")
    y -= 6 * mm

    c.setFont("Helvetica", 10)
    for item in items:
        c.drawString(20 * mm, y, str(item["description"])[:50])
        c.drawRightString(135 * mm, y, str(item["quantity"]))
        c.drawRightString(165 * mm, y, f"{item['unit_price']:,.2f}")
        c.drawRightString(190 * mm, y, f"{item['amount']:,.2f}")
        y -= 6 * mm

    y -= 4 * mm
    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(190 * mm, y, f"Total: Rs. {quotation['amount']:,.2f}")

    c.showPage()
    c.save()
    return buffer.getvalue()


def upload_quotation_pdf(quotation_code: str, version: int, pdf_bytes: bytes) -> str:
    """Uploads to the 'quotation-pdfs' Supabase Storage bucket (create it —
    public — in the Supabase dashboard first, see README) and returns its
    public URL."""
    path = f"{quotation_code}-v{version}.pdf"
    bucket = supabase.storage.from_("quotation-pdfs")
    bucket.upload(path, pdf_bytes, {"content-type": "application/pdf", "upsert": "true"})
    return bucket.get_public_url(path)
