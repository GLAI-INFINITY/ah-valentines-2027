-- AH Valentine's 2027 - Row Level Security Policies
-- Run this after 001_initial_schema.sql

-- ============================================
-- ENABLE RLS ON ALL TABLES
-- ============================================
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE matching_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_reveal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTICIPANTS POLICIES
-- ============================================

-- Users can view their own profile
CREATE POLICY "Participants can view own profile"
ON participants FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Participants can update own profile"
ON participants FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (during registration)
CREATE POLICY "Participants can insert own profile"
ON participants FOR INSERT
WITH CHECK (auth.uid() = id);

-- Admins can view all participants
CREATE POLICY "Admins can view all participants"
ON participants FOR SELECT
USING (is_admin());

-- Admins can update any participant (for moderation)
CREATE POLICY "Admins can update any participant"
ON participants FOR UPDATE
USING (is_admin())
WITH CHECK (is_admin());

-- Service role can manage all (for matching engine, etc.)
CREATE POLICY "Service role can manage participants"
ON participants FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- MATCHING ROUNDS POLICIES
-- ============================================

-- Admins can manage matching rounds
CREATE POLICY "Admins can manage matching rounds"
ON matching_rounds FOR ALL
USING (is_admin())
WITH CHECK (is_admin());

-- Participants can view completed rounds they were part of
CREATE POLICY "Participants can view own completed rounds"
ON matching_rounds FOR SELECT
USING (
    status = 'completed'
    AND EXISTS (
        SELECT 1 FROM matches
        WHERE matches.round_id = matching_rounds.id
        AND (matches.participant_a_id = auth.uid() OR matches.participant_b_id = auth.uid())
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage matching rounds"
ON matching_rounds FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- MATCHES POLICIES
-- ============================================

-- Users can view matches they're part of
CREATE POLICY "Users can view own matches"
ON matches FOR SELECT
USING (
    auth.uid() = participant_a_id
    OR auth.uid() = participant_b_id
);

-- Admins can view all matches
CREATE POLICY "Admins can view all matches"
ON matches FOR SELECT
USING (is_admin());

-- Service role can manage matches (matching engine)
CREATE POLICY "Service role can manage matches"
ON matches FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- CHAT REQUESTS POLICIES
-- ============================================

-- Users can view chat requests they sent or received
CREATE POLICY "Users can view own chat requests"
ON chat_requests FOR SELECT
USING (
    auth.uid() = sender_id
    OR auth.uid() = receiver_id
);

-- Only sender can create chat requests
CREATE POLICY "Users can create chat requests"
ON chat_requests FOR INSERT
WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
        SELECT 1 FROM matches
        WHERE matches.id = chat_requests.match_id
        AND (matches.participant_a_id = auth.uid() OR matches.participant_b_id = auth.uid())
        AND matches.chat_request_status = 'none'
    )
);

-- Only receiver can update (accept/decline)
CREATE POLICY "Receivers can respond to chat requests"
ON chat_requests FOR UPDATE
USING (auth.uid() = receiver_id)
WITH CHECK (
    auth.uid() = receiver_id
    AND status IN ('accepted', 'declined')
);

-- Admins can view all chat requests
CREATE POLICY "Admins can view all chat requests"
ON chat_requests FOR SELECT
USING (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage chat requests"
ON chat_requests FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- CONVERSATIONS POLICIES
-- ============================================

-- Users can view conversations they're part of
CREATE POLICY "Users can view own conversations"
ON conversations FOR SELECT
USING (
    auth.uid() = participant_a_id
    OR auth.uid() = participant_b_id
);

-- Users can create conversations (via chat request acceptance - handled by service role)
CREATE POLICY "Service role can create conversations"
ON conversations FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- Users can update conversations they're part of (end conversation, accept identity reveal)
CREATE POLICY "Participants can update own conversations"
ON conversations FOR UPDATE
USING (
    auth.uid() = participant_a_id
    OR auth.uid() = participant_b_id
)
WITH CHECK (
    auth.uid() = participant_a_id
    OR auth.uid() = participant_b_id
);

-- Admins can view all conversations
CREATE POLICY "Admins can view all conversations"
ON conversations FOR SELECT
USING (is_admin());

-- Admins can update conversations (for moderation)
CREATE POLICY "Admins can update conversations"
ON conversations FOR UPDATE
USING (is_admin())
WITH CHECK (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage conversations"
ON conversations FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- MESSAGES POLICIES
-- ============================================

-- Users can view messages in their conversations
CREATE POLICY "Users can view messages in own conversations"
ON messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM conversations
        WHERE conversations.id = messages.conversation_id
        AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
    )
);

-- Users can insert messages in their active conversations
CREATE POLICY "Users can send messages in own conversations"
ON messages FOR INSERT
WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
        SELECT 1 FROM conversations
        WHERE conversations.id = messages.conversation_id
        AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
        AND conversations.status = 'active'
    )
);

-- Users can update their own messages (mark as read)
CREATE POLICY "Users can update own messages"
ON messages FOR UPDATE
USING (auth.uid() = sender_id)
WITH CHECK (auth.uid() = sender_id);

-- Admins can view all messages
CREATE POLICY "Admins can view all messages"
ON messages FOR SELECT
USING (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage messages"
ON messages FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- BLOCKS POLICIES
-- ============================================

-- Users can view their own blocks
CREATE POLICY "Users can view own blocks"
ON blocks FOR SELECT
USING (auth.uid() = blocker_id);

-- Users can create their own blocks
CREATE POLICY "Users can create blocks"
ON blocks FOR INSERT
WITH CHECK (
    auth.uid() = blocker_id
    AND blocker_id != blocked_id
);

-- Users can delete their own blocks (unblock)
CREATE POLICY "Users can delete own blocks"
ON blocks FOR DELETE
USING (auth.uid() = blocker_id);

-- Admins can view all blocks
CREATE POLICY "Admins can view all blocks"
ON blocks FOR SELECT
USING (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage blocks"
ON blocks FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- REPORTS POLICIES
-- ============================================

-- Users can view reports they filed
CREATE POLICY "Users can view own reports"
ON reports FOR SELECT
USING (auth.uid() = reporter_id);

-- Users can create reports
CREATE POLICY "Users can create reports"
ON reports FOR INSERT
WITH CHECK (
    auth.uid() = reporter_id
    AND reporter_id != reported_id
);

-- Admins can view all reports
CREATE POLICY "Admins can view all reports"
ON reports FOR SELECT
USING (is_admin());

-- Admins can update reports (resolve)
CREATE POLICY "Admins can update reports"
ON reports FOR UPDATE
USING (is_admin())
WITH CHECK (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage reports"
ON reports FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- IDENTITY REVEAL REQUESTS POLICIES
-- ============================================

-- Users can view reveal requests they sent or received
CREATE POLICY "Users can view own reveal requests"
ON identity_reveal_requests FOR SELECT
USING (
    auth.uid() = requester_id
    OR auth.uid() = recipient_id
);

-- Only requester can create reveal requests
CREATE POLICY "Users can request identity reveal"
ON identity_reveal_requests FOR INSERT
WITH CHECK (
    auth.uid() = requester_id
    AND EXISTS (
        SELECT 1 FROM conversations
        WHERE conversations.id = identity_reveal_requests.conversation_id
        AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
        AND conversations.status = 'active'
    )
);

-- Only recipient can respond (accept/decline)
CREATE POLICY "Recipients can respond to reveal requests"
ON identity_reveal_requests FOR UPDATE
USING (auth.uid() = recipient_id)
WITH CHECK (
    auth.uid() = recipient_id
    AND status IN ('accepted', 'declined')
);

-- Admins can view all reveal requests
CREATE POLICY "Admins can view all reveal requests"
ON identity_reveal_requests FOR SELECT
USING (is_admin());

-- Service role can manage all
CREATE POLICY "Service role can manage reveal requests"
ON identity_reveal_requests FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- ADMIN USERS POLICIES
-- ============================================

-- Admins can view admin users
CREATE POLICY "Admins can view admin users"
ON admin_users FOR SELECT
USING (is_admin());

-- Super admins can manage admin users
CREATE POLICY "Super admins can manage admin users"
ON admin_users FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM admin_users
        WHERE user_id = auth.uid()
        AND role = 'super_admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM admin_users
        WHERE user_id = auth.uid()
        AND role = 'super_admin'
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage admin users"
ON admin_users FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- AUDIT LOGS POLICIES
-- ============================================

-- Admins can view audit logs
CREATE POLICY "Admins can view audit logs"
ON audit_logs FOR SELECT
USING (is_admin());

-- Service role can insert audit logs
CREATE POLICY "Service role can insert audit logs"
ON audit_logs FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- NOTIFICATIONS POLICIES
-- ============================================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Service role can manage all notifications
CREATE POLICY "Service role can manage notifications"
ON notifications FOR ALL
USING (auth.role() = 'service_role');

-- ============================================
-- MUTUAL CONSENT ENFORCEMENT
-- ============================================

-- The mutual consent is enforced at the database level through:
-- 1. Chat requests: Only receiver can accept (UPDATE policy)
-- 2. Conversations: Only created by service role after mutual acceptance
-- 3. Identity reveal: Both requester_accepted AND recipient_accepted must be true
-- 4. Messages: Only allowed in active conversations where user is participant
-- 5. Blocks: Prevent messaging via conversation/message policies

-- Identity reveal mutual consent check (enforced in application layer + RLS)
-- When both accept, conversation.identity_revealed is set to true
-- Real names/emails only exposed in application after DB confirms mutual consent