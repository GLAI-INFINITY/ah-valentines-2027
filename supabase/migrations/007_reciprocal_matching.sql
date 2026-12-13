-- AH Valentine's 2027 — reciprocal-preference automatic matchmaking.
-- All matching writes happen in this transaction; the browser never creates match rows.

ALTER TABLE public.participant_profiles
  ADD COLUMN IF NOT EXISTS interests TEXT[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.matching_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL UNIQUE REFERENCES public.participant_profiles(id) ON DELETE CASCADE,
  age INTEGER NOT NULL CHECK (age BETWEEN 18 AND 100),
  gender TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
  preferred_gender TEXT NOT NULL CHECK (preferred_gender IN ('MEN', 'WOMEN', 'EVERYONE')),
  min_age INTEGER NOT NULL DEFAULT 18 CHECK (min_age BETWEEN 18 AND 100),
  max_age INTEGER NOT NULL DEFAULT 100 CHECK (max_age BETWEEN 18 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT matching_preferences_age_range CHECK (min_age <= max_age)
);

CREATE TABLE IF NOT EXISTS public.matchmaking_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL UNIQUE REFERENCES public.participant_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'matched', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_requests_queue
  ON public.matchmaking_requests(status, created_at)
  WHERE status = 'pending';

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS compatibility_score INTEGER,
  ADD COLUMN IF NOT EXISTS shared_interests TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS match_reasons TEXT[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.event_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL DEFAULT 'AH Valentine's 2027',
  registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  matching_open BOOLEAN NOT NULL DEFAULT FALSE,
  minimum_age INTEGER NOT NULL DEFAULT 18 CHECK (minimum_age >= 18),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.event_settings (event_name, matching_open)
SELECT 'AH Valentine's 2027', FALSE
WHERE NOT EXISTS (SELECT 1 FROM public.event_settings);

ALTER TABLE public.matching_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants manage own matching preferences" ON public.matching_preferences;
CREATE POLICY "Participants manage own matching preferences"
ON public.matching_preferences FOR ALL TO authenticated
USING (participant_id = auth.uid())
WITH CHECK (participant_id = auth.uid());

DROP POLICY IF EXISTS "Participants view own matchmaking request" ON public.matchmaking_requests;
CREATE POLICY "Participants view own matchmaking request"
ON public.matchmaking_requests FOR SELECT TO authenticated
USING (participant_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage matching preferences" ON public.matching_preferences;
CREATE POLICY "Admins manage matching preferences"
ON public.matching_preferences FOR ALL TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage matchmaking requests" ON public.matchmaking_requests;
CREATE POLICY "Admins manage matchmaking requests"
ON public.matchmaking_requests FOR ALL TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Participants read event settings" ON public.event_settings;
CREATE POLICY "Participants read event settings"
ON public.event_settings FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admins manage event settings" ON public.event_settings;
CREATE POLICY "Admins manage event settings"
ON public.event_settings FOR ALL TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.request_automatic_match()
RETURNS TABLE(match_id UUID, match_status TEXT, matched_participant_id UUID, compatibility_score INTEGER, shared_interests TEXT[])
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID;
  v_my_pref public.matching_preferences%ROWTYPE;
  v_candidate_id UUID;
  v_round_id UUID;
  v_match_id UUID;
  v_shared TEXT[];
  v_score INTEGER;
  v_reasons TEXT[];
BEGIN
  v_me := auth.uid();
  IF v_me IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_me::text, 0));

  IF NOT EXISTS (SELECT 1 FROM public.event_settings WHERE matching_open = TRUE) THEN
    RAISE EXCEPTION 'Matching is not currently enabled';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.participant_profiles
    WHERE id = v_me AND is_eligible = TRUE AND is_verified = TRUE AND suspended_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Participant is not eligible for matching';
  END IF;

  SELECT * INTO v_my_pref
  FROM public.matching_preferences
  WHERE participant_id = v_me;

  IF NOT FOUND THEN RAISE EXCEPTION 'Save matching preferences before requesting a match'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.matches
    WHERE (participant_a_id = v_me OR participant_b_id = v_me)
      AND status IN ('pending', 'active')
  ) THEN
    RAISE EXCEPTION 'You already have a pending or active match';
  END IF;

  INSERT INTO public.matchmaking_requests(participant_id, status)
  VALUES (v_me, 'pending')
  ON CONFLICT (participant_id) DO UPDATE
    SET status = 'pending', updated_at = NOW()
    WHERE public.matchmaking_requests.status <> 'matched';

  SELECT mr.participant_id
  INTO v_candidate_id
  FROM public.matchmaking_requests mr
  JOIN public.participant_profiles pp ON pp.id = mr.participant_id
  JOIN public.matching_preferences mp ON mp.participant_id = mr.participant_id
  WHERE mr.status = 'pending'
    AND mr.participant_id <> v_me
    AND pp.is_eligible = TRUE
    AND pp.is_verified = TRUE
    AND pp.suspended_at IS NULL
    AND v_my_pref.age BETWEEN mp.min_age AND mp.max_age
    AND mp.age BETWEEN v_my_pref.min_age AND v_my_pref.max_age
    AND (
      mp.preferred_gender = 'EVERYONE'
      OR (mp.preferred_gender = 'MEN' AND v_my_pref.gender = 'MALE')
      OR (mp.preferred_gender = 'WOMEN' AND v_my_pref.gender = 'FEMALE')
    )
    AND (
      v_my_pref.preferred_gender = 'EVERYONE'
      OR (v_my_pref.preferred_gender = 'MEN' AND mp.gender = 'MALE')
      OR (v_my_pref.preferred_gender = 'WOMEN' AND mp.gender = 'FEMALE')
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (b.blocker_id = v_me AND b.blocked_id = mr.participant_id)
         OR (b.blocker_id = mr.participant_id AND b.blocked_id = v_me)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.matches m
      WHERE (m.participant_a_id = v_me AND m.participant_b_id = mr.participant_id)
         OR (m.participant_a_id = mr.participant_id AND m.participant_b_id = v_me)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.matches m
      WHERE (m.participant_a_id = mr.participant_id OR m.participant_b_id = mr.participant_id)
        AND m.status IN ('pending', 'active')
    )
  ORDER BY mr.created_at ASC
  LIMIT 1
  FOR UPDATE OF mr SKIP LOCKED;

  IF v_candidate_id IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, 'queued'::TEXT, NULL::UUID, NULL::INTEGER, ARRAY[]::TEXT[];
    RETURN;
  END IF;

  SELECT id INTO v_round_id
  FROM public.matching_rounds
  WHERE name = 'Automatic matching' AND status = 'open'
  ORDER BY round_number DESC LIMIT 1;

  IF v_round_id IS NULL THEN
    INSERT INTO public.matching_rounds(round_number, name, status, created_by)
    VALUES (
      COALESCE((SELECT MAX(round_number) + 1 FROM public.matching_rounds), 1),
      'Automatic matching', 'open', v_me
    )
    RETURNING id INTO v_round_id;
  END IF;

  SELECT COALESCE(array_agg(x.interest ORDER BY x.interest), ARRAY[]::TEXT[])
  INTO v_shared
  FROM (
    SELECT unnest(me.interests) AS interest
    FROM public.participant_profiles me
    WHERE me.id = v_me
    INTERSECT
    SELECT unnest(candidate.interests)
    FROM public.participant_profiles candidate
    WHERE candidate.id = v_candidate_id
  ) x;

  v_score := LEAST(100, 60 + COALESCE(cardinality(v_shared), 0) * 10);
  v_reasons := ARRAY['Reciprocal age and gender preferences match'];
  IF cardinality(v_shared) > 0 THEN
    v_reasons := array_append(v_reasons, 'Shared interests');
  END IF;

  INSERT INTO public.matches(
    round_id, participant_a_id, participant_b_id, status,
    matched_at, compatibility_score, shared_interests, match_reasons
  )
  VALUES (
    v_round_id, LEAST(v_me, v_candidate_id), GREATEST(v_me, v_candidate_id),
    'pending', NOW(), v_score, v_shared, v_reasons
  )
  RETURNING id INTO v_match_id;

  UPDATE public.matchmaking_requests
  SET status = 'matched', updated_at = NOW()
  WHERE participant_id IN (v_me, v_candidate_id);

  INSERT INTO public.notifications(user_id, type, title, body, data)
  VALUES
    (v_me, 'match_created', 'A match is waiting', 'You have a new anonymous match. Review it and choose whether to accept.', jsonb_build_object('match_id', v_match_id)),
    (v_candidate_id, 'match_created', 'A match is waiting', 'You have a new anonymous match. Review it and choose whether to accept.', jsonb_build_object('match_id', v_match_id));

  RETURN QUERY
  SELECT v_match_id, 'pending'::TEXT, v_candidate_id, v_score, v_shared;
END;
$$;

REVOKE ALL ON FUNCTION public.request_automatic_match() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_automatic_match() TO authenticated;


-- Admin fallback processes the same participant-request queue using the exact same
-- matching function. It does not implement a second pairing algorithm.
CREATE OR REPLACE FUNCTION public.run_queued_matching()
RETURNS TABLE(processed_requests INTEGER, created_matches INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_requester UUID;
  v_previous_subject TEXT;
  v_before UUID;
  v_created INTEGER := 0;
  v_processed INTEGER := 0;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  v_previous_subject := current_setting('request.jwt.claim.sub', TRUE);

  FOR v_requester IN
    SELECT participant_id
    FROM public.matchmaking_requests
    WHERE status = 'pending'
    ORDER BY created_at
  LOOP
    BEGIN
      v_processed := v_processed + 1;
      SELECT id INTO v_before
      FROM public.matches
      WHERE (participant_a_id = v_requester OR participant_b_id = v_requester)
        AND status IN ('pending', 'active')
      LIMIT 1;

      PERFORM set_config('request.jwt.claim.sub', v_requester::text, TRUE);
      PERFORM * FROM public.request_automatic_match();

      IF v_before IS NULL AND EXISTS (
        SELECT 1 FROM public.matches
        WHERE (participant_a_id = v_requester OR participant_b_id = v_requester)
          AND status = 'pending'
      ) THEN
        v_created := v_created + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- A concurrent request or ineligible queue entry should not abort the batch.
      CONTINUE;
    END;
  END LOOP;

  PERFORM set_config('request.jwt.claim.sub', COALESCE(v_previous_subject, ''), TRUE);
  RETURN QUERY SELECT v_processed, v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.run_queued_matching() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.run_queued_matching() TO authenticated;
