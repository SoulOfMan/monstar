CREATE POLICY "Service manages private files" ON public.download_files FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE POLICY "Service manages download events" ON public.download_events FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE INDEX download_events_resource_idx ON public.download_events(resource_id);