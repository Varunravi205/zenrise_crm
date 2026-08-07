-- =====================================================================
-- Storage buckets for uploaded files. Run after 0001_init.sql.
-- All three buckets are public-read (simplest for an internal tool that
-- sits behind FastAPI auth already); only the two written to directly
-- from the browser need an INSERT policy for `authenticated` users —
-- quotation-pdfs is only ever written by the backend's service-role key,
-- which bypasses storage RLS entirely.
-- =====================================================================

insert into storage.buckets (id, name, public)
values
  ('customer-documents', 'customer-documents', true),
  ('site-visit-photos', 'site-visit-photos', true),
  ('quotation-pdfs', 'quotation-pdfs', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('customer-documents', 'site-visit-photos'));

create policy "Public can read uploaded files"
  on storage.objects for select to public
  using (bucket_id in ('customer-documents', 'site-visit-photos', 'quotation-pdfs'));
