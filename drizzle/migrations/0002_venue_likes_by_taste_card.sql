CREATE TABLE public.venue_likes (
  device_id text NOT NULL,
  venue_id text NOT NULL,
  card text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, venue_id)
);
CREATE INDEX venue_likes_card_venue_idx ON public.venue_likes (card, venue_id);
GRANT ALL ON public.venue_likes TO service_role;
ALTER TABLE public.venue_likes ENABLE ROW LEVEL SECURITY;

-- Replaces one device's likes with the list it sends; a null card removes them all.
CREATE FUNCTION public.sync_venue_likes(p_device text, p_card text, p_venues text[])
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
    WHERE v ~ '^[A-Za-z0-9_.:-]{1,80}$'
    ON CONFLICT (device_id, venue_id) DO UPDATE SET card = excluded.card;
END;
$$;

-- Like totals per place for one taste card; never exposes devices.
CREATE FUNCTION public.get_card_likes(p_card text)
RETURNS TABLE (venue_id text, likes bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT venue_id, count(*) AS likes FROM public.venue_likes
  WHERE card = p_card GROUP BY venue_id ORDER BY likes DESC, venue_id LIMIT 1000;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_venue_likes(text, text, text[]) FROM public;
REVOKE EXECUTE ON FUNCTION public.get_card_likes(text) FROM public;
GRANT EXECUTE ON FUNCTION public.sync_venue_likes(text, text, text[]) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_card_likes(text) TO anon, authenticated, service_role;