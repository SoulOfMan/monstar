DROP POLICY "Admins read ratings" ON public.download_ratings;
CREATE POLICY "Admins read ratings" ON public.download_ratings FOR SELECT TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'::public.app_role));