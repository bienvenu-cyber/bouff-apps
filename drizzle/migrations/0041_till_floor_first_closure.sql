CREATE OR REPLACE FUNCTION private.till_floor(p_restaurant_id uuid)
 RETURNS timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  -- Première clôture : seulement la journée en cours (coupure à 4 h, heure du Bénin).
  -- Ensuite : tout ce qui n'est pas encore clôturé depuis le début de la première clôture.
  SELECT COALESCE(
    (SELECT min(period_start) FROM public.cashier_closures WHERE restaurant_id = p_restaurant_id),
    (date_trunc('day', (now() - interval '4 hours') AT TIME ZONE 'Africa/Porto-Novo') + interval '4 hours') AT TIME ZONE 'Africa/Porto-Novo');
$$;