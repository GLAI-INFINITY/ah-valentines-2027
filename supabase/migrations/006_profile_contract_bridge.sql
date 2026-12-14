-- AH Valentine's 2027 — compatibility bridge for the application profile contract.
-- This is an additive migration. Existing participant IDs and foreign keys are preserved.
-- The profile UUID intentionally equals auth.users.id for this transition so every
-- existing participant FK remains valid while the application moves to one profile API.
-- A later, separately reviewed migration can remove the legacy participants table only
-- after all SQL functions, policies, views, and admin endpoints have been ported.

CREATE TABLE IF NOT EXISTS public.participant_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    anonymous_display_name TEXT NOT NULL UNIQUE,
    anonymous_identifier TEXT NOT NULL UNIQUE DEFAULT (
      'AH-2027-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
    ),
    introduction TEXT,
    is_eligible BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    withdrawal_requested_at TIMESTAMPTZ,
    suspended_at TIMESTAMPTZ,
    suspension_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT participant_profiles_identity_matches_auth CHECK (id = user_id)
);

CREATE INDEX IF NOT EXISTS idx_participant_profiles_user_id
  ON public.participant_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_participant_profiles_eligible
  ON public.participant_profiles(is_eligible) WHERE is_eligible;
CREATE INDEX IF NOT EXISTS idx_participant_profiles_suspended
  ON public.participant_profiles(suspended_at) WHERE suspended_at IS NOT NULL;

-- Backfill profiles for accounts already present in the legacy participant table.
INSERT INTO public.participant_profiles (
  id, user_id, anonymous_display_name, introduction, is_eligible,
  is_verified, suspended_at, suspension_reason, created_at, updated_at
)
SELECT
  p.id,
  p.id,
  p.anonymous_display_name,
  NULLIF(p.introduction, ''),
  p.status = 'active' AND p.is_profile_complete,
  COALESCE(u.email_confirmed_at IS NOT NULL, FALSE),
  CASE WHEN p.status = 'suspended' OR p.status = 'banned' THEN p.updated_at ELSE NULL END,
  CASE WHEN p.status = 'suspended' OR p.status = 'banned' THEN p.status ELSE NULL END,
  COALESCE(p.created_at, NOW()),
  COALESCE(p.updated_at, NOW())
FROM public.participants p
LEFT JOIN auth.users u ON u.id = p.id
ON CONFLICT (id) DO UPDATE SET
  anonymous_display_name = EXCLUDED.anonymous_display_name,
  introduction = EXCLUDED.introduction,
  updated_at = GREATEST(public.participant_profiles.updated_at, EXCLUDED.updated_at);

-- Keep legacy SQL functions and the application profile API coherent during migration.
CREATE OR REPLACE FUNCTION public.sync_profile_to_legacy_participant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  account_email TEXT;
BEGIN
  SELECT email INTO account_email FROM auth.users WHERE id = NEW.user_id;
  IF account_email IS NULL THEN
    RAISE EXCEPTION 'Auth account email is required for participant profile';
  END IF;

  INSERT INTO public.participants (
    id, email, anonymous_display_name, introduction,
    is_profile_complete, status, created_at, updated_at
  )
  VALUES (
    NEW.user_id, account_email, NEW.anonymous_display_name,
    COALESCE(NEW.introduction, ''), TRUE,
    CASE WHEN NEW.suspended_at IS NOT NULL THEN 'suspended'
         WHEN NEW.is_eligible THEN 'active' ELSE 'pending_verification' END,
    NEW.created_at, NEW.updated_at
  )
  ON CONFLICT (id) DO UPDATE SET
    anonymous_display_name = EXCLUDED.anonymous_display_name,
    introduction = EXCLUDED.introduction,
    is_profile_complete = EXCLUDED.is_profile_complete,
    status = EXCLUDED.status,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS participant_profiles_sync_legacy ON public.participant_profiles;
CREATE TRIGGER participant_profiles_sync_legacy
AFTER INSERT OR UPDATE OF anonymous_display_name, introduction, is_eligible, suspended_at
ON public.participant_profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_to_legacy_participant();

ALTER TABLE public.participant_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view own profile" ON public.participant_profiles;
CREATE POLICY "Participants can view own profile"
ON public.participant_profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Participants can create own profile" ON public.participant_profiles;
CREATE POLICY "Participants can create own profile"
ON public.participant_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND id = auth.uid());

DROP POLICY IF EXISTS "Participants can update own profile" ON public.participant_profiles;
CREATE POLICY "Participants can update own profile"
ON public.participant_profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id AND id = auth.uid());

DROP POLICY IF EXISTS "Admins can view all participant profiles" ON public.participant_profiles;
CREATE POLICY "Admins can view all participant profiles"
ON public.participant_profiles FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update participant profiles" ON public.participant_profiles;
CREATE POLICY "Admins can update participant profiles"
ON public.participant_profiles FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Add the lifecycle fields expected by the unified application. Existing chat-request
-- state remains a separate concern and is not repurposed as match acceptance.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'completed', 'withdrawn', 'cancelled')),
  ADD COLUMN IF NOT EXISTS matched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ended_by UUID REFERENCES public.participants(id),
  ADD COLUMN IF NOT EXISTS ended_reason TEXT,
  ADD COLUMN IF NOT EXISTS participant_a_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS participant_b_accepted BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches(status);

-- Explicitly keep this bridge non-destructive. The legacy table remains the FK target
-- until every function, view, RLS policy and admin query has been migrated and tested.


-- Mutual match acceptance: a match becomes active only after both matched users
-- explicitly accept. The row lock makes simultaneous responses safe.
CREATE OR REPLACE FUNCTION public.respond_to_match(
  p_match_id UUID,
  p_accept BOOLEAN
)
RETURNS TABLE(match_status TEXT, participant_a_accepted BOOLEAN, participant_b_accepted BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_match public.matches%ROWTYPE;
BEGIN
  SELECT id INTO v_profile_id
  FROM public.participant_profiles
  WHERE user_id = auth.uid();

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Participant profile not found';
  END IF;

  SELECT * INTO v_match
  FROM public.matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match not found';
  END IF;

  IF v_profile_id NOT IN (v_match.participant_a_id, v_match.participant_b_id) THEN
    RAISE EXCEPTION 'Not authorized to respond to this match';
  END IF;

  IF v_match.status <> 'pending' THEN
    RAISE EXCEPTION 'Match is no longer pending';
  END IF;

  IF NOT p_accept THEN
    UPDATE public.matches
    SET status = 'cancelled',
        ended_at = NOW(),
        ended_by = v_profile_id,
        ended_reason = 'A participant declined the match',
        updated_at = NOW()
    WHERE id = p_match_id;
  ELSIF v_profile_id = v_match.participant_a_id THEN
    UPDATE public.matches
    SET participant_a_accepted = TRUE,
        status = CASE WHEN participant_b_accepted THEN 'active' ELSE 'pending' END,
        updated_at = NOW()
    WHERE id = p_match_id;
  ELSE
    UPDATE public.matches
    SET participant_b_accepted = TRUE,
        status = CASE WHEN participant_a_accepted THEN 'active' ELSE 'pending' END,
        updated_at = NOW()
    WHERE id = p_match_id;
  END IF;

  RETURN QUERY
  SELECT m.status, m.participant_a_accepted, m.participant_b_accepted
  FROM public.matches m
  WHERE m.id = p_match_id;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_match(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_to_match(UUID, BOOLEAN) TO authenticated;


-- Verification and moderation flags are server-controlled, not editable by participants.
CREATE OR REPLACE FUNCTION public.protect_participant_profile_controls()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email_confirmed_at TIMESTAMPTZ;
BEGIN
  SELECT email_confirmed_at INTO v_email_confirmed_at
  FROM auth.users
  WHERE id = NEW.user_id;

  NEW.is_verified := (v_email_confirmed_at IS NOT NULL);

  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.is_eligible := OLD.is_eligible;
      NEW.suspended_at := OLD.suspended_at;
      NEW.suspension_reason := OLD.suspension_reason;
    ELSE
      NEW.is_eligible := TRUE;
      NEW.suspended_at := NULL;
      NEW.suspension_reason := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS participant_profiles_protect_controls ON public.participant_profiles;
CREATE TRIGGER participant_profiles_protect_controls
BEFORE INSERT OR UPDATE ON public.participant_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_participant_profile_controls();
