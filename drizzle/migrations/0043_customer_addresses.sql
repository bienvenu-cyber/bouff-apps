CREATE TABLE public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id text NOT NULL,
  label text NOT NULL DEFAULT 'Adresse',
  delivery_address text NOT NULL DEFAULT '',
  details text,
  latitude double precision,
  longitude double precision,
  selected boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_id)
);
CREATE INDEX customer_addresses_user_idx ON public.customer_addresses (user_id, position);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_addresses TO authenticated;
GRANT ALL ON public.customer_addresses TO service_role;

ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients manage their own addresses"
  ON public.customer_addresses FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Remplace d'un seul coup la liste d'adresses du client connecté (20 max).
CREATE OR REPLACE FUNCTION public.customer_addresses_replace(p_addresses jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Connectez-vous pour enregistrer une adresse.';
  END IF;
  IF p_addresses IS NULL OR jsonb_typeof(p_addresses) <> 'array' THEN
    RAISE EXCEPTION 'Liste d''adresses invalide.';
  END IF;

  DELETE FROM public.customer_addresses WHERE user_id = v_uid;

  INSERT INTO public.customer_addresses
    (user_id, client_id, label, delivery_address, details, latitude, longitude, selected, position)
  SELECT v_uid,
         left(a.value->>'_id', 80),
         left(coalesce(nullif(a.value->>'label', ''), 'Adresse'), 80),
         left(coalesce(a.value->>'deliveryAddress', ''), 300),
         left(nullif(a.value->>'details', ''), 300),
         CASE WHEN jsonb_typeof(a.value->'latitude') = 'number' THEN (a.value->>'latitude')::double precision END,
         CASE WHEN jsonb_typeof(a.value->'longitude') = 'number' THEN (a.value->>'longitude')::double precision END,
         coalesce((a.value->>'selected')::boolean, false),
         a.ord::integer
  FROM jsonb_array_elements(p_addresses) WITH ORDINALITY AS a(value, ord)
  WHERE coalesce(a.value->>'_id', '') <> '' AND a.ord <= 20
  ON CONFLICT (user_id, client_id) DO NOTHING;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_addresses_replace(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_addresses_replace(jsonb) TO authenticated;