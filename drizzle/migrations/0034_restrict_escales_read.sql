DROP POLICY IF EXISTS "escales readable" ON public.escales;
CREATE POLICY "escales public live" ON public.escales FOR SELECT TO anon, authenticated USING (status IN ('live','done'));
CREATE POLICY "escales managers read" ON public.escales FOR SELECT TO authenticated USING (private.manages_restaurant(auth.uid(), restaurant_id));