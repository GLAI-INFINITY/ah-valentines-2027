-- AH Valentine's 2027 — align chat, conversation, message and notification contracts.
-- Legacy column names remain available to existing SQL policies/functions during the port.

ALTER TABLE public.chat_requests
  ADD COLUMN IF NOT EXISTS requester_id UUID REFERENCES public.participants(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS recipient_id UUID REFERENCES public.participants(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ;

UPDATE public.chat_requests
SET requester_id = COALESCE(requester_id, sender_id),
    recipient_id = COALESCE(recipient_id, receiver_id),
    requested_at = COALESCE(requested_at, created_at, NOW());

ALTER TABLE public.chat_requests
  ALTER COLUMN requested_at SET DEFAULT NOW(),
  ALTER COLUMN requested_at SET NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_chat_request_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.requester_id IS DISTINCT FROM OLD.requester_id THEN
    NEW.sender_id := NEW.requester_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.sender_id IS DISTINCT FROM OLD.sender_id THEN
    NEW.requester_id := NEW.sender_id;
  ELSE
    NEW.sender_id := COALESCE(NEW.sender_id, NEW.requester_id);
    NEW.requester_id := COALESCE(NEW.requester_id, NEW.sender_id);
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.recipient_id IS DISTINCT FROM OLD.recipient_id THEN
    NEW.receiver_id := NEW.recipient_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.receiver_id IS DISTINCT FROM OLD.receiver_id THEN
    NEW.recipient_id := NEW.receiver_id;
  ELSE
    NEW.receiver_id := COALESCE(NEW.receiver_id, NEW.recipient_id);
    NEW.recipient_id := COALESCE(NEW.recipient_id, NEW.receiver_id);
  END IF;

  NEW.requested_at := COALESCE(NEW.requested_at, NEW.created_at, NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS chat_requests_sync_contract ON public.chat_requests;
CREATE TRIGGER chat_requests_sync_contract
BEFORE INSERT OR UPDATE ON public.chat_requests
FOR EACH ROW EXECUTE FUNCTION public.sync_chat_request_contract();

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS chat_request_id UUID REFERENCES public.chat_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS end_reason TEXT,
  ADD COLUMN IF NOT EXISTS identity_reveal_status TEXT NOT NULL DEFAULT 'none'
    CHECK (identity_reveal_status IN ('none', 'requested', 'mutual', 'declined')),
  ADD COLUMN IF NOT EXISTS identity_revealed_at TIMESTAMPTZ;

UPDATE public.conversations
SET started_at = COALESCE(started_at, created_at, NOW()),
    end_reason = COALESCE(end_reason, ended_reason);

ALTER TABLE public.conversations
  ALTER COLUMN started_at SET DEFAULT NOW(),
  ALTER COLUMN started_at SET NOT NULL;

ALTER TABLE public.identity_reveal_requests
  ADD COLUMN IF NOT EXISTS message TEXT;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

UPDATE public.messages SET sent_at = COALESCE(created_at, NOW()) WHERE sent_at IS NULL;

ALTER TABLE public.messages
  ALTER COLUMN sent_at SET DEFAULT NOW(),
  ALTER COLUMN sent_at SET NOT NULL;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS reference_id UUID,
  ADD COLUMN IF NOT EXISTS reference_type TEXT,
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE public.notifications
SET is_read = COALESCE(read, FALSE),
    reference_id = COALESCE(
      reference_id,
      CASE
        WHEN data->>'reference_id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
    reference_type = COALESCE(reference_type, data->>'reference_type');

CREATE OR REPLACE FUNCTION public.sync_notification_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.is_read := COALESCE(NEW.is_read, NEW.read, FALSE);
    NEW.read := NEW.is_read;
  ELSIF NEW.is_read IS DISTINCT FROM OLD.is_read THEN
    NEW.read := NEW.is_read;
  ELSIF NEW.read IS DISTINCT FROM OLD.read THEN
    NEW.is_read := NEW.read;
  ELSE
    NEW.is_read := COALESCE(NEW.is_read, NEW.read, FALSE);
    NEW.read := NEW.is_read;
  END IF;
  IF NEW.reference_id IS NOT NULL THEN
    NEW.data := COALESCE(NEW.data, '{}'::jsonb) || jsonb_build_object('reference_id', NEW.reference_id);
  END IF;
  IF NEW.reference_type IS NOT NULL THEN
    NEW.data := COALESCE(NEW.data, '{}'::jsonb) || jsonb_build_object('reference_type', NEW.reference_type);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_sync_contract ON public.notifications;
CREATE TRIGGER notifications_sync_contract
BEFORE INSERT OR UPDATE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.sync_notification_contract();

CREATE INDEX IF NOT EXISTS idx_chat_requests_requester_id
  ON public.chat_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_chat_requests_recipient_id
  ON public.chat_requests(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_reference
  ON public.notifications(reference_type, reference_id);


-- Preserve the legacy columns while accepting the notification names emitted by
-- the unified participant actions.
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check CHECK (type IN (
    'chat_request_received',
    'chat_request_accepted',
    'chat_request_declined',
    'new_message',
    'identity_reveal_requested',
    'identity_reveal_request',
    'identity_reveal_accepted',
    'identity_reveal_declined',
    'match_created',
    'match_found',
    'conversation_ended',
    'user_blocked',
    'user_reported',
    'admin_action',
    'system_announcement',
    'report_submitted',
    'report_resolved',
    'account_suspended',
    'account_reinstated'
  ));

CREATE OR REPLACE FUNCTION public.sync_conversation_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.end_reason IS DISTINCT FROM OLD.end_reason THEN
    NEW.ended_reason := NEW.end_reason;
  ELSIF TG_OP = 'UPDATE' AND NEW.ended_reason IS DISTINCT FROM OLD.ended_reason THEN
    NEW.end_reason := NEW.ended_reason;
  ELSE
    NEW.end_reason := COALESCE(NEW.end_reason, NEW.ended_reason);
    NEW.ended_reason := COALESCE(NEW.ended_reason, NEW.end_reason);
  END IF;

  NEW.started_at := COALESCE(NEW.started_at, NEW.created_at, NOW());
  IF NEW.identity_revealed THEN
    NEW.identity_reveal_status := 'mutual';
    NEW.identity_revealed_at := COALESCE(NEW.identity_revealed_at, NOW());
  ELSIF NEW.identity_reveal_status = 'mutual' THEN
    NEW.identity_revealed := TRUE;
    NEW.identity_revealed_at := COALESCE(NEW.identity_revealed_at, NOW());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS conversations_sync_contract ON public.conversations;
CREATE TRIGGER conversations_sync_contract
BEFORE INSERT OR UPDATE ON public.conversations
FOR EACH ROW EXECUTE FUNCTION public.sync_conversation_contract();

        THEN (data->>'reference_id')::UUID
        ELSE NULL
      END
    ),
    reference_type = COALESCE(reference_type, data->>'reference_type');

CREATE OR REPLACE FUNCTION public.sync_notification_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.read := COALESCE(NEW.is_read, NEW.read, FALSE);
  NEW.is_read := COALESCE(NEW.is_read, NEW.read, FALSE);
  IF NEW.reference_id IS NOT NULL THEN
    NEW.data := COALESCE(NEW.data, '{}'::jsonb) || jsonb_build_object('reference_id', NEW.reference_id);
  END IF;
  IF NEW.reference_type IS NOT NULL THEN
    NEW.data := COALESCE(NEW.data, '{}'::jsonb) || jsonb_build_object('reference_type', NEW.reference_type);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_sync_contract ON public.notifications;
CREATE TRIGGER notifications_sync_contract
BEFORE INSERT OR UPDATE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.sync_notification_contract();

CREATE INDEX IF NOT EXISTS idx_chat_requests_requester_id
  ON public.chat_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_chat_requests_recipient_id
  ON public.chat_requests(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_reference
  ON public.notifications(reference_type, reference_id);


-- Preserve the legacy columns while accepting the notification names emitted by
-- the unified participant actions.
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check CHECK (type IN (
    'chat_request_received',
    'chat_request_accepted',
    'chat_request_declined',
    'new_message',
    'identity_reveal_requested',
    'identity_reveal_request',
    'identity_reveal_accepted',
    'identity_reveal_declined',
    'match_created',
    'match_found',
    'conversation_ended',
    'user_blocked',
    'user_reported',
    'admin_action',
    'system_announcement',
    'report_submitted',
    'report_resolved',
    'account_suspended',
    'account_reinstated'
  ));

CREATE OR REPLACE FUNCTION public.sync_conversation_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.end_reason := COALESCE(NEW.end_reason, NEW.ended_reason);
  NEW.ended_reason := COALESCE(NEW.ended_reason, NEW.end_reason);
  NEW.started_at := COALESCE(NEW.started_at, NEW.created_at, NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS conversations_sync_contract ON public.conversations;
CREATE TRIGGER conversations_sync_contract
BEFORE INSERT OR UPDATE ON public.conversations
FOR EACH ROW EXECUTE FUNCTION public.sync_conversation_contract();
