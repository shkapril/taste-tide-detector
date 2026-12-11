CREATE OR REPLACE FUNCTION public.sync_venue_likes(p_device text, p_card text, p_venues text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_device IS NULL OR length(p_device) < 16 OR length(p_device) > 64 THEN
    RAISE EXCEPTION 'invalid device';
  END IF;
  IF p_card IS NULL THEN
    DELETE FROM public.venue_likes WHERE device_id = p_device;
    RETURN;
  END IF;
  IF NOT (p_card = ANY (ARRAY['india','korea','indonesia','thailand','mexico','japan','united-states','vietnam','philippines','greece','france','italy','spain','turkey','china','belgium'])) THEN
    RAISE EXCEPTION 'invalid card';
  END IF;
  IF coalesce(cardinality(p_venues), 0) > 300 THEN
    RAISE EXCEPTION 'too many venues';
  END IF;
  DELETE FROM public.venue_likes
    WHERE device_id = p_device AND NOT (venue_id = ANY (coalesce(p_venues, '{}')));
  INSERT INTO public.venue_likes (device_id, venue_id, card)
    SELECT DISTINCT p_device, v, p_card FROM unnest(coalesce(p_venues, '{}')) AS v
    WHERE v ~ '^[A-Za-z0-9_.:-]{1,120}$'
    ON CONFLICT (device_id, venue_id) DO UPDATE SET card = excluded.card;
END;
$$;