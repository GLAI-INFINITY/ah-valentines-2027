-- AH Valentine's 2027 - Database Functions (Fixed)
-- Run this after 003_realtime.sql

-- ============================================
-- MATCHING ENGINE FUNCTION
-- ============================================

-- Fisher-Yates shuffle for random matching
CREATE OR REPLACE FUNCTION run_matching_engine(round_id UUID)
RETURNS TABLE(
    participant_a_id UUID,
    participant_b_id UUID,
    match_id UUID
) AS $$
DECLARE
    eligible_participants UUID[];
    participant_count INTEGER;
    i INTEGER;
    j INTEGER;
    temp UUID;
    pa_id UUID;
    pb_id UUID;
    m_id UUID;
BEGIN
    -- Verify round exists and is in correct status
    IF NOT EXISTS (
        SELECT 1 FROM matching_rounds
        WHERE id = run_matching_engine.round_id
        AND status IN ('open', 'running')
    ) THEN
        RAISE EXCEPTION 'Invalid round or round not in open/running status';
    END IF;

    -- Get eligible participants (active, profile complete, not suspended/banned)
    SELECT ARRAY_AGG(id) INTO eligible_participants
    FROM participants
    WHERE status = 'active'
    AND is_profile_complete = TRUE
    AND id NOT IN (
        SELECT participant_a_id FROM matches WHERE round_id = run_matching_engine.round_id
        UNION
        SELECT participant_b_id FROM matches WHERE round_id = run_matching_engine.round_id
    );

    participant_count := array_length(eligible_participants, 1);

    IF participant_count < 4 THEN
        RAISE EXCEPTION 'Not enough eligible participants (minimum 4 required)';
    END IF;

    IF participant_count % 2 != 0 THEN
        RAISE EXCEPTION 'Odd number of participants - matching requires even number';
    END IF;

    -- Fisher-Yates shuffle
    FOR i IN REVERSE participant_count .. 2 LOOP
        j := floor(random() * i + 1)::INTEGER;
        temp := eligible_participants[i];
        eligible_participants[i] := eligible_participants[j];
        eligible_participants[j] := temp;
    END LOOP;

    -- Create matches in pairs and return them
    FOR i IN 1 .. participant_count / 2 LOOP
        INSERT INTO matches (round_id, participant_a_id, participant_b_id)
        VALUES (round_id, eligible_participants[2*i-1], eligible_participants[2*i])
        RETURNING participant_a_id, participant_b_id, id
        INTO pa_id, pb_id, m_id;

        participant_a_id := pa_id;
        participant_b_id := pb_id;
        match_id := m_id;
        RETURN NEXT;
    END LOOP;

    -- Update round status
    UPDATE matching_rounds
    SET status = 'completed', completed_at = NOW()
    WHERE id = round_id;

    RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- CREATE MATCHING ROUND FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION create_matching_round(
    p_round_number INTEGER,
    p_name TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_max_matches_per_participant INTEGER DEFAULT 3,
    p_eligibility_criteria JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    new_round_id UUID;
BEGIN
    -- Only administrators may create matching rounds.
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    -- Check if round number already exists
    IF EXISTS (SELECT 1 FROM matching_rounds WHERE round_number = p_round_number) THEN
        RAISE EXCEPTION 'Round number % already exists', p_round_number;
    END IF;

    INSERT INTO matching_rounds (
        round_number,
        name,
        description,
        max_matches_per_participant,
        eligibility_criteria,
        status,
        created_by
    ) VALUES (
        p_round_number,
        p_name,
        p_description,
        p_max_matches_per_participant,
        p_eligibility_criteria,
        'draft',
        auth.uid()
    )
    RETURNING id INTO new_round_id;

    RETURN new_round_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- SEND CHAT REQUEST FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION send_chat_request(
    p_match_id UUID,
    p_message TEXT DEFAULT ''
)
RETURNS UUID AS $$
DECLARE
    match_record RECORD;
    new_request_id UUID;
BEGIN
    -- Get match and verify user is a participant
    SELECT * INTO match_record
    FROM matches
    WHERE id = p_match_id
    AND (participant_a_id = auth.uid() OR participant_b_id = auth.uid());

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Match not found or user not a participant';
    END IF;

    -- Check if chat request already exists
    IF match_record.chat_request_status != 'none' THEN
        RAISE EXCEPTION 'Chat request already exists for this match';
    END IF;

    -- Check if users are blocked
    IF are_users_blocked(auth.uid(), get_match_partner(p_match_id, auth.uid())) THEN
        RAISE EXCEPTION 'Cannot send chat request to blocked user';
    END IF;

    -- Create chat request
    INSERT INTO chat_requests (match_id, sender_id, receiver_id, message)
    VALUES (
        p_match_id,
        auth.uid(),
        get_match_partner(p_match_id, auth.uid()),
        p_message
    )
    RETURNING id INTO new_request_id;

    -- Update match status
    UPDATE matches
    SET chat_request_status = 'pending', chat_request_id = new_request_id
    WHERE id = p_match_id;

    RETURN new_request_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- RESPOND TO CHAT REQUEST FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION respond_to_chat_request(
    p_chat_request_id UUID,
    p_action TEXT
)
RETURNS UUID AS $$
DECLARE
    request_record RECORD;
    conversation_id UUID;
    other_participant UUID;
BEGIN
    -- Validate action
    IF p_action NOT IN ('accept', 'decline') THEN
        RAISE EXCEPTION 'Invalid action: must be accept or decline';
    END IF;

    -- Get chat request and verify user is receiver
    SELECT cr.*, m.participant_a_id, m.participant_b_id
    INTO request_record
    FROM chat_requests cr
    JOIN matches m ON m.id = cr.match_id
    WHERE cr.id = p_chat_request_id
    AND cr.receiver_id = auth.uid()
    AND cr.status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Chat request not found or not authorized';
    END IF;

    other_participant := CASE
        WHEN request_record.participant_a_id = auth.uid() THEN request_record.participant_b_id
        ELSE request_record.participant_a_id
    END;

    -- Update chat request
    UPDATE chat_requests
    SET status = p_action || 'd', responded_at = NOW()
    WHERE id = p_chat_request_id;

    IF p_action = 'accept' THEN
        -- Create conversation
        INSERT INTO conversations (participant_a_id, participant_b_id, match_id)
        VALUES (auth.uid(), other_participant, request_record.match_id)
        RETURNING id INTO conversation_id;

        -- Update match
        UPDATE matches
        SET chat_request_status = 'accepted', conversation_id = conversation_id
        WHERE id = request_record.match_id;

        RETURN conversation_id;
    ELSE
        -- Update match status
        UPDATE matches
        SET chat_request_status = 'declined'
        WHERE id = request_record.match_id;

        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- REQUEST IDENTITY REVEAL FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION request_identity_reveal(
    p_conversation_id UUID
)
RETURNS UUID AS $$
DECLARE
    conversation_record RECORD;
    new_request_id UUID;
    other_participant UUID;
BEGIN
    -- Verify user is part of conversation
    SELECT * INTO conversation_record
    FROM conversations
    WHERE id = p_conversation_id
    AND (participant_a_id = auth.uid() OR participant_b_id = auth.uid())
    AND status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Conversation not found or not active';
    END IF;

    -- Check if identity already revealed
    IF conversation_record.identity_revealed THEN
        RAISE EXCEPTION 'Identity already revealed in this conversation';
    END IF;

    -- Check if request already exists
    IF EXISTS (
        SELECT 1 FROM identity_reveal_requests
        WHERE conversation_id = p_conversation_id
        AND requester_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Identity reveal request already sent';
    END IF;

    other_participant := get_other_participant(p_conversation_id, auth.uid());

    -- Create reveal request
    INSERT INTO identity_reveal_requests (conversation_id, requester_id, recipient_id, requester_accepted)
    VALUES (p_conversation_id, auth.uid(), other_participant, TRUE)
    RETURNING id INTO new_request_id;

    RETURN new_request_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- RESPOND TO IDENTITY REVEAL FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION respond_to_identity_reveal(
    p_request_id UUID,
    p_action TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    request_record RECORD;
    conversation_record RECORD;
    both_accepted BOOLEAN;
BEGIN
    -- Validate action
    IF p_action NOT IN ('accept', 'decline') THEN
        RAISE EXCEPTION 'Invalid action: must be accept or decline';
    END IF;

    -- Get request and verify user is recipient
    SELECT * INTO request_record
    FROM identity_reveal_requests
    WHERE id = p_request_id
    AND recipient_id = auth.uid()
    AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Identity reveal request not found or not authorized';
    END IF;

    -- Update request
    IF p_action = 'accept' THEN
        UPDATE identity_reveal_requests
        SET
            status = 'accepted',
            responded_at = NOW(),
            recipient_accepted = TRUE
        WHERE id = p_request_id;
    ELSE
        UPDATE identity_reveal_requests
        SET
            status = 'declined',
            responded_at = NOW()
        WHERE id = p_request_id;
    END IF;

    IF p_action = 'accept' THEN
        -- Check if both have accepted
        SELECT requester_accepted, recipient_accepted
        INTO request_record
        FROM identity_reveal_requests
        WHERE id = p_request_id;

        IF request_record.requester_accepted AND request_record.recipient_accepted THEN
            -- Both accepted - reveal identity
            UPDATE conversations
            SET identity_revealed = TRUE
            WHERE id = request_record.conversation_id;
        END IF;
    ELSE
        -- Declined - no further action needed
        NULL;
    END IF;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- END CONVERSATION FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION end_conversation(
    p_conversation_id UUID,
    p_reason TEXT DEFAULT ''
)
RETURNS BOOLEAN AS $$
DECLARE
    conversation_record RECORD;
BEGIN
    -- Verify user is part of conversation
    SELECT * INTO conversation_record
    FROM conversations
    WHERE id = p_conversation_id
    AND (participant_a_id = auth.uid() OR participant_b_id = auth.uid())
    AND status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Conversation not found or not active';
    END IF;

    UPDATE conversations
    SET
        status = 'ended',
        ended_at = NOW(),
        ended_by = auth.uid(),
        ended_reason = p_reason
    WHERE id = p_conversation_id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- BLOCK USER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION block_user(
    p_blocked_id UUID,
    p_reason TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    new_block_id UUID;
BEGIN
    -- Prevent self-block
    IF p_blocked_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot block yourself';
    END IF;

    -- Check if user exists
    IF NOT EXISTS (SELECT 1 FROM participants WHERE id = p_blocked_id) THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    -- Check if already blocked
    IF EXISTS (SELECT 1 FROM blocks WHERE blocker_id = auth.uid() AND blocked_id = p_blocked_id) THEN
        RAISE EXCEPTION 'User already blocked';
    END IF;

    -- Create block
    INSERT INTO blocks (blocker_id, blocked_id, reason)
    VALUES (auth.uid(), p_blocked_id, p_reason)
    RETURNING id INTO new_block_id;

    -- End any active conversations between them
    UPDATE conversations
    SET
        status = 'blocked',
        ended_at = NOW(),
        ended_by = auth.uid(),
        ended_reason = 'User blocked'
    WHERE status = 'active'
    AND (
        (participant_a_id = auth.uid() AND participant_b_id = p_blocked_id)
        OR (participant_a_id = p_blocked_id AND participant_b_id = auth.uid())
    );

    -- Decline any pending chat requests between them
    UPDATE chat_requests
    SET status = 'declined', responded_at = NOW()
    WHERE status = 'pending'
    AND (
        (sender_id = auth.uid() AND receiver_id = p_blocked_id)
        OR (sender_id = p_blocked_id AND receiver_id = auth.uid())
    );

    RETURN new_block_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- UNBLOCK USER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION unblock_user(
    p_blocked_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    DELETE FROM blocks
    WHERE blocker_id = auth.uid()
    AND blocked_id = p_blocked_id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- REPORT USER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION report_user(
    p_reported_id UUID,
    p_category TEXT,
    p_description TEXT,
    p_match_id UUID DEFAULT NULL,
    p_conversation_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    new_report_id UUID;
BEGIN
    -- Validate category
    IF p_category NOT IN ('harassment', 'spam', 'inappropriate_content', 'fake_profile', 'safety_concern', 'other') THEN
        RAISE EXCEPTION 'Invalid category';
    END IF;

    -- Prevent self-report
    IF p_reported_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot report yourself';
    END IF;

    -- Check if user exists
    IF NOT EXISTS (SELECT 1 FROM participants WHERE id = p_reported_id) THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    -- Validate that at least one of match_id or conversation_id is provided
    IF p_match_id IS NULL AND p_conversation_id IS NULL THEN
        RAISE EXCEPTION 'Either match_id or conversation_id must be provided';
    END IF;

    -- Validate match_id if provided
    IF p_match_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM matches
            WHERE id = p_match_id
            AND (participant_a_id = auth.uid() OR participant_b_id = auth.uid())
        ) THEN
            RAISE EXCEPTION 'Match not found or user not a participant';
        END IF;
    END IF;

    -- Validate conversation_id if provided
    IF p_conversation_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM conversations
            WHERE id = p_conversation_id
            AND (participant_a_id = auth.uid() OR participant_b_id = auth.uid())
        ) THEN
            RAISE EXCEPTION 'Conversation not found or user not a participant';
        END IF;
    END IF;

    INSERT INTO reports (reporter_id, reported_id, match_id, conversation_id, category, description)
    VALUES (auth.uid(), p_reported_id, p_match_id, p_conversation_id, p_category, p_description)
    RETURNING id INTO new_report_id;

    RETURN new_report_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- ADMIN ACTIONS
-- ============================================

CREATE OR REPLACE FUNCTION update_participant_status(
    p_user_id UUID,
    p_status TEXT,
    p_reason TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Validate status
    IF p_status NOT IN ('active', 'suspended', 'banned') THEN
        RAISE EXCEPTION 'Invalid status: must be active, suspended, or banned';
    END IF;

    -- Verify admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    -- Prevent admin from banning themselves
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot change own status';
    END IF;

    UPDATE participants
    SET status = p_status
    WHERE id = p_user_id;

    -- If banned, end all conversations and block
    IF p_status = 'banned' THEN
        UPDATE conversations
        SET status = 'blocked', ended_at = NOW(), ended_by = auth.uid(), ended_reason = 'User banned'
        WHERE status = 'active'
        AND (participant_a_id = p_user_id OR participant_b_id = p_user_id);

        -- Block from all other users (optional - creates mutual blocks)
        -- This is handled by application logic if needed
    END IF;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION resolve_report(
    p_report_id UUID,
    p_action_type TEXT,
    p_reason TEXT,
    p_target_user_id UUID DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    report_record RECORD;
BEGIN
    -- Validate action type
    IF p_action_type NOT IN ('dismiss', 'warning', 'content_removal', 'temporary_suspension', 'permanent_ban') THEN
        RAISE EXCEPTION 'Invalid action_type';
    END IF;

    -- Verify admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    -- Get report
    SELECT * INTO report_record
    FROM reports
    WHERE id = p_report_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Report not found';
    END IF;

    -- Update report
    UPDATE reports
    SET
        status = 'resolved',
        admin_notes = p_reason,
        resolved_by = auth.uid(),
        resolved_at = NOW()
    WHERE id = p_report_id;

    -- Apply action
    CASE p_action_type
        WHEN 'dismiss' THEN
            -- No further action
            NULL;
        WHEN 'warning' THEN
            -- Log warning (could create warnings table)
            NULL;
        WHEN 'content_removal' THEN
            -- Handled by application (delete messages, etc.)
            NULL;
        WHEN 'temporary_suspension' THEN
            IF p_target_user_id IS NOT NULL THEN
                PERFORM update_participant_status(p_target_user_id, 'suspended', p_reason);
            END IF;
        WHEN 'permanent_ban' THEN
            IF p_target_user_id IS NOT NULL THEN
                PERFORM update_participant_status(p_target_user_id, 'banned', p_reason);
            END IF;
    END CASE;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- AUDIT LOGGING
-- ============================================

CREATE OR REPLACE FUNCTION log_admin_action(
    p_action_type TEXT,
    p_target_type TEXT,
    p_target_id UUID DEFAULT NULL,
    p_details JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    log_id UUID;
BEGIN
    -- Verify admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    INSERT INTO audit_logs (admin_user_id, action_type, target_type, target_id, details)
    VALUES (auth.uid(), p_action_type, p_target_type, p_target_id, p_details)
    RETURNING id INTO log_id;

    RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- GRANT PERMISSIONS
-- ============================================

-- Grant execute on functions to authenticated users
GRANT EXECUTE ON FUNCTION run_matching_engine(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION create_matching_round(INTEGER, TEXT, TEXT, INTEGER, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION send_chat_request(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION respond_to_chat_request(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION request_identity_reveal(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION respond_to_identity_reveal(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION end_conversation(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION block_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION unblock_user(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION report_user(UUID, TEXT, TEXT, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_participant_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION resolve_report(UUID, TEXT, TEXT, UUID, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION log_admin_action(TEXT, TEXT, UUID, JSONB) TO authenticated;

-- Grant execute on helper functions
GRANT EXECUTE ON FUNCTION is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION are_users_blocked(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_other_participant(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_match_partner(UUID, UUID) TO authenticated;

-- Service role gets all permissions
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- The legacy batch matcher is superseded by request_automatic_match/run_queued_matching.
-- Keep its definition for migration compatibility but prevent participant-triggered execution.
REVOKE ALL ON FUNCTION run_matching_engine(UUID) FROM PUBLIC, anon, authenticated;
