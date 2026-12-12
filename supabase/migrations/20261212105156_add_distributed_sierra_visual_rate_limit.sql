CREATE TABLE IF NOT EXISTS public.sierra_visual_rate_limits (
  scope_hash text PRIMARY KEY CHECK (scope_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sierra_visual_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.sierra_visual_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sierra_visual_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_sierra_visual_rate_limit(
  p_scope_hash text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_count integer;
BEGIN
  IF p_scope_hash !~ '^[a-f0-9]{64}$'
     OR p_limit < 1 OR p_limit > 1000
     OR p_window_seconds < 30 OR p_window_seconds > 3600 THEN
    RAISE EXCEPTION 'Invalid SIERRA visual rate limit input';
  END IF;

  INSERT INTO public.sierra_visual_rate_limits
    (scope_hash, window_started_at, request_count, updated_at)
  VALUES
    (p_scope_hash, v_now, 1, v_now)
  ON CONFLICT (scope_hash) DO UPDATE SET
    request_count = CASE
      WHEN public.sierra_visual_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) THEN 1
      ELSE public.sierra_visual_rate_limits.request_count + 1
    END,
    window_started_at = CASE
      WHEN public.sierra_visual_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) THEN v_now
      ELSE public.sierra_visual_rate_limits.window_started_at
    END,
    updated_at = v_now
  RETURNING request_count INTO v_count;

  -- Opportunistic cleanup; the table stores only one-way scope hashes.
  IF mod(extract(epoch FROM v_now)::bigint, 600) = 0 THEN
    DELETE FROM public.sierra_visual_rate_limits
    WHERE updated_at < v_now - interval '2 days';
  END IF;

  RETURN v_count <= p_limit;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.consume_sierra_visual_rate_limit(text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_sierra_visual_rate_limit(text, integer, integer)
  TO service_role;
