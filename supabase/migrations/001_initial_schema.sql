-- AH Valentine's 2027 - Initial Database Schema
-- Run this first in Supabase SQL Editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- PARTICIPANTS TABLE
-- ============================================
CREATE TABLE participants (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    anonymous_display_name TEXT NOT NULL UNIQUE,
    introduction TEXT DEFAULT '',
    avatar_url TEXT,
    is_profile_complete BOOLEAN DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned', 'pending_verification')),
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_participants_email ON participants(email);
CREATE INDEX idx_participants_anonymous_display_name ON participants(anonymous_display_name);
CREATE INDEX idx_participants_status ON participants(status);
CREATE INDEX idx_participants_last_active ON participants(last_active_at DESC);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_participants_updated_at
    BEFORE UPDATE ON participants
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- MATCHING ROUNDS TABLE
-- ============================================
CREATE TABLE matching_rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_number INTEGER NOT NULL UNIQUE,
    name TEXT,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'running', 'completed', 'cancelled')),
    eligibility_criteria JSONB DEFAULT '{}',
    max_matches_per_participant INTEGER DEFAULT 3,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_matching_rounds_status ON matching_rounds(status);
CREATE INDEX idx_matching_rounds_round_number ON matching_rounds(round_number);

CREATE TRIGGER update_matching_rounds_updated_at
    BEFORE UPDATE ON matching_rounds
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- MATCHES TABLE
-- ============================================
CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES matching_rounds(id) ON DELETE CASCADE,
    participant_a_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    participant_b_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    chat_request_status TEXT NOT NULL DEFAULT 'none' CHECK (chat_request_status IN ('none', 'pending', 'accepted', 'declined', 'expired')),
    chat_request_id UUID,
    conversation_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(round_id, participant_a_id, participant_b_id),
    CHECK (participant_a_id != participant_b_id)
);

CREATE INDEX idx_matches_round_id ON matches(round_id);
CREATE INDEX idx_matches_participant_a ON matches(participant_a_id);
CREATE INDEX idx_matches_participant_b ON matches(participant_b_id);
CREATE INDEX idx_matches_chat_request_status ON matches(chat_request_status);

CREATE TRIGGER update_matches_updated_at
    BEFORE UPDATE ON matches
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- CHAT REQUESTS TABLE
-- ============================================
CREATE TABLE chat_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    message TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    responded_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(match_id, sender_id)
);

CREATE INDEX idx_chat_requests_match_id ON chat_requests(match_id);
CREATE INDEX idx_chat_requests_sender_id ON chat_requests(sender_id);
CREATE INDEX idx_chat_requests_receiver_id ON chat_requests(receiver_id);
CREATE INDEX idx_chat_requests_status ON chat_requests(status);
CREATE INDEX idx_chat_requests_expires_at ON chat_requests(expires_at);

CREATE TRIGGER update_chat_requests_updated_at
    BEFORE UPDATE ON chat_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    participant_a_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    participant_b_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'blocked')),
    identity_revealed BOOLEAN DEFAULT FALSE,
    participant_a_identity_accepted BOOLEAN DEFAULT FALSE,
    participant_b_identity_accepted BOOLEAN DEFAULT FALSE,
    ended_at TIMESTAMPTZ,
    ended_by UUID REFERENCES participants(id),
    ended_reason TEXT,
    last_message_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (participant_a_id != participant_b_id)
);

CREATE INDEX idx_conversations_participant_a ON conversations(participant_a_id);
CREATE INDEX idx_conversations_participant_b ON conversations(participant_b_id);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_last_message_at ON conversations(last_message_at DESC);
CREATE INDEX idx_conversations_match_id ON conversations(match_id);

CREATE TRIGGER update_conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_status ON messages(status);

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- BLOCKS TABLE
-- ============================================
CREATE TABLE blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blocker_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(blocker_id, blocked_id),
    CHECK (blocker_id != blocked_id)
);

CREATE INDEX idx_blocks_blocker_id ON blocks(blocker_id);
CREATE INDEX idx_blocks_blocked_id ON blocks(blocked_id);

-- ============================================
-- REPORTS TABLE
-- ============================================
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    reported_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
    conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('harassment', 'spam', 'inappropriate_content', 'fake_profile', 'safety_concern', 'other')),
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'resolved', 'dismissed')),
    admin_notes TEXT,
    resolved_by UUID REFERENCES auth.users(id),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (reporter_id != reported_id)
);

CREATE INDEX idx_reports_reporter_id ON reports(reporter_id);
CREATE INDEX idx_reports_reported_id ON reports(reported_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_category ON reports(category);
CREATE INDEX idx_reports_match_id ON reports(match_id);
CREATE INDEX idx_reports_conversation_id ON reports(conversation_id);

CREATE TRIGGER update_reports_updated_at
    BEFORE UPDATE ON reports
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- IDENTITY REVEAL REQUESTS TABLE
-- ============================================
CREATE TABLE identity_reveal_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    requester_accepted BOOLEAN DEFAULT FALSE,
    recipient_accepted BOOLEAN DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    responded_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(conversation_id, requester_id),
    CHECK (requester_id != recipient_id)
);

CREATE INDEX idx_identity_reveal_conversation_id ON identity_reveal_requests(conversation_id);
CREATE INDEX idx_identity_reveal_requester_id ON identity_reveal_requests(requester_id);
CREATE INDEX idx_identity_reveal_recipient_id ON identity_reveal_requests(recipient_id);
CREATE INDEX idx_identity_reveal_status ON identity_reveal_requests(status);

CREATE TRIGGER update_identity_reveal_requests_updated_at
    BEFORE UPDATE ON identity_reveal_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ADMIN USERS TABLE
-- ============================================
CREATE TABLE admin_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin', 'moderator')),
    permissions JSONB DEFAULT '{}',
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_admin_users_user_id ON admin_users(user_id);
CREATE INDEX idx_admin_users_role ON admin_users(role);

CREATE TRIGGER update_admin_users_updated_at
    BEFORE UPDATE ON admin_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- AUDIT LOGS TABLE
-- ============================================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action_type TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id UUID,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_admin_user_id ON audit_logs(admin_user_id);
CREATE INDEX idx_audit_logs_action_type ON audit_logs(action_type);
CREATE INDEX idx_audit_logs_target_type ON audit_logs(target_type);
CREATE INDEX idx_audit_logs_target_id ON audit_logs(target_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN (
        'chat_request_received',
        'chat_request_accepted',
        'chat_request_declined',
        'new_message',
        'identity_reveal_requested',
        'identity_reveal_accepted',
        'identity_reveal_declined',
        'match_created',
        'conversation_ended',
        'user_blocked',
        'user_reported',
        'admin_action',
        'system_announcement'
    )),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_type ON notifications(type);

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM admin_users
        WHERE user_id = is_admin.user_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if users are blocked (either direction)
CREATE OR REPLACE FUNCTION are_users_blocked(user_a UUID, user_b UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM blocks
        WHERE (blocker_id = user_a AND blocked_id = user_b)
           OR (blocker_id = user_b AND blocked_id = user_a)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get other participant in conversation
CREATE OR REPLACE FUNCTION get_other_participant(conversation_id UUID, current_user_id UUID)
RETURNS UUID AS $$
DECLARE
    other_id UUID;
BEGIN
    SELECT CASE
        WHEN participant_a_id = current_user_id THEN participant_b_id
        ELSE participant_a_id
    END INTO other_id
    FROM conversations
    WHERE id = get_other_participant.conversation_id
      AND (participant_a_id = current_user_id OR participant_b_id = current_user_id);
    RETURN other_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get other participant in match
CREATE OR REPLACE FUNCTION get_match_partner(match_id UUID, current_user_id UUID)
RETURNS UUID AS $$
DECLARE
    partner_id UUID;
BEGIN
    SELECT CASE
        WHEN participant_a_id = current_user_id THEN participant_b_id
        ELSE participant_a_id
    END INTO partner_id
    FROM matches
    WHERE id = get_match_partner.match_id
      AND (participant_a_id = current_user_id OR participant_b_id = current_user_id);
    RETURN partner_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;