CREATE TABLE public.stock_import_20261223 (source_key text PRIMARY KEY, target_name text NOT NULL, category text NOT NULL, payload jsonb NOT NULL);
ALTER TABLE public.stock_import_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.stock_import_20261223 FROM anon, authenticated;
COMMENT ON TABLE public.stock_import_20261223 IS 'Private staging for owner-requested inventory dated 2026-12-23; no app access.';