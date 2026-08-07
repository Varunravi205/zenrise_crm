-- =====================================================================
-- Optional starter data — run after 0001_init.sql.
-- Safe to edit before running; re-running is idempotent (ON CONFLICT).
-- =====================================================================

insert into companies (name, quotation_prefix, project_prefix, financial_year_start_month)
values ('Zenrise', 'QT', 'PRJ', 4)
on conflict do nothing;

insert into roles (name) values
  ('Admin'),
  ('Sales Executive'),
  ('Coordinator'),
  ('Engineer'),
  ('Vendor Manager')
on conflict (name) do nothing;

insert into lead_sources (name) values
  ('Referral'),
  ('Website'),
  ('Facebook Ads'),
  ('Google Ads'),
  ('Walk-in'),
  ('Cold Call')
on conflict (name) do nothing;

insert into districts (name) values
  ('Pune'),
  ('Mumbai'),
  ('Nagpur'),
  ('Nashik'),
  ('Aurangabad')
on conflict (name) do nothing;
