-- AH Valentine's 2027 - Additional Admin Tables & Views
-- Run this after 004_functions.sql

-- ============================================
-- ADMIN SETTINGS TABLE
-- ============================================
CREATE TABLE admin_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'general',
    updated_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_admin_settings_category ON admin_settings(category);

CREATE TRIGGER update_admin_settings_updated_at
    BEFORE UPDATE ON admin_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view admin settings"
ON admin_settings FOR SELECT
USING (is_admin());

CREATE POLICY "Super admins can manage admin settings"
ON admin_settings FOR ALL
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

-- Insert default settings
INSERT INTO admin_settings (key, value, description, category) VALUES
('min_matching_participants', '4', 'Minimum participants required to run a matching round', 'matching'),
('max_matches_per_round', '3', 'Maximum matches per participant per round', 'matching'),
('chat_request_expiry_days', '7', 'Days until chat request expires', 'messaging'),
('identity_reveal_expiry_days', '7', 'Days until identity reveal request expires', 'messaging'),
('conversation_timeout_days', '14', 'Days of inactivity before conversation auto-ends', 'messaging'),
('max_message_length', '4000', 'Maximum message length in characters', 'messaging'),
('enable_matching', 'true', 'Enable/disable matching feature globally', 'features'),
('enable_identity_reveal', 'true', 'Enable/disable identity reveal feature', 'features'),
('enable_block_report', 'true', 'Enable/disable block/report features', 'features'),
('registration_open', 'true', 'Allow new registrations', 'auth'),
('maintenance_mode', 'false', 'Enable maintenance mode', 'general');

-- ============================================
-- SYSTEM ANNOUNCEMENTS TABLE
-- ============================================
CREATE TABLE system_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'error')),
    target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'active', 'admins')),
    is_active BOOLEAN DEFAULT TRUE,
    starts_at TIMESTAMPTZ DEFAULT NOW(),
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_system_announcements_active ON system_announcements(is_active, starts_at, ends_at);
CREATE INDEX idx_system_announcements_target ON system_announcements(target_audience);

CREATE TRIGGER update_system_announcements_updated_at
    BEFORE UPDATE ON system_announcements
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE system_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage announcements"
ON system_announcements FOR ALL
USING (is_admin())
WITH CHECK (is_admin());

CREATE POLICY "Users can view active announcements"
ON system_announcements FOR SELECT
USING (
    is_active = TRUE
    AND starts_at <= NOW()
    AND (ends_at IS NULL OR ends_at > NOW())
    AND (target_audience = 'all' OR target_audience = 'active')
);

-- ============================================
-- VIEWS FOR ADMIN DASHBOARD
-- ============================================

-- Participant stats view
CREATE OR REPLACE VIEW admin_participant_stats AS
SELECT
    COUNT(*) FILTER (WHERE status = 'active') AS active_count,
    COUNT(*) FILTER (WHERE status = 'suspended') AS suspended_count,
    COUNT(*) FILTER (WHERE status = 'banned') AS banned_count,
    COUNT(*) FILTER (WHERE status = 'pending_verification') AS pending_verification_count,
    COUNT(*) FILTER (WHERE is_profile_complete = TRUE) AS complete_profiles,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') AS new_24h,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') AS new_7d,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') AS new_30d,
    COUNT(*) AS total_count
FROM participants;

-- Matching round stats view
CREATE OR REPLACE VIEW admin_matching_stats AS
SELECT
    mr.id,
    mr.round_number,
    mr.name,
    mr.status,
    mr.max_matches_per_participant,
    COUNT(m.id) AS total_matches,
    COUNT(m.id) FILTER (WHERE m.chat_request_status = 'pending') AS pending_requests,
    COUNT(m.id) FILTER (WHERE m.chat_request_status = 'accepted') AS accepted_requests,
    COUNT(m.id) FILTER (WHERE m.chat_request_status = 'declined') AS declined_requests,
    mr.created_at,
    mr.started_at,
    mr.completed_at
FROM matching_rounds mr
LEFT JOIN matches m ON m.round_id = mr.id
GROUP BY mr.id, mr.round_number, mr.name, mr.status, mr.max_matches_per_participant, mr.created_at, mr.started_at, mr.completed_at;

-- Conversation stats view
CREATE OR REPLACE VIEW admin_conversation_stats AS
SELECT
    COUNT(*) FILTER (WHERE status = 'active') AS active_conversations,
    COUNT(*) FILTER (WHERE status = 'ended') AS ended_conversations,
    COUNT(*) FILTER (WHERE status = 'blocked') AS blocked_conversations,
    COUNT(*) FILTER (WHERE identity_revealed = TRUE) AS revealed_identities,
    COUNT(*) AS total_conversations,
    AVG(EXTRACT(EPOCH FROM (ended_at - created_at))/3600) AS avg_duration_hours
FROM conversations;

-- Report stats view
CREATE OR REPLACE VIEW admin_report_stats AS
SELECT
    COUNT(*) FILTER (WHERE status = 'pending') AS pending_reports,
    COUNT(*) FILTER (WHERE status = 'reviewing') AS reviewing_reports,
    COUNT(*) FILTER (WHERE status = 'resolved') AS resolved_reports,
    COUNT(*) FILTER (WHERE status = 'dismissed') AS dismissed_reports,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') AS new_24h,
    COUNT(*) AS total_reports
FROM reports;

-- Message stats view
CREATE OR REPLACE VIEW admin_message_stats AS
SELECT
    COUNT(*) AS total_messages,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') AS messages_24h,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') AS messages_7d,
    COUNT(DISTINCT conversation_id) AS conversations_with_messages
FROM messages;

-- Block stats view
CREATE OR REPLACE VIEW admin_block_stats AS
SELECT
    COUNT(*) AS total_blocks,
    COUNT(DISTINCT blocker_id) AS unique_blockers,
    COUNT(DISTINCT blocked_id) AS unique_blocked
FROM blocks;

-- ============================================
-- HELPER FUNCTIONS FOR ADMIN
-- ============================================

-- Get participant with details for admin
CREATE OR REPLACE FUNCTION get_participant_admin_details(p_user_id UUID)
RETURNS TABLE(
    id UUID,
    email TEXT,
    anonymous_display_name TEXT,
    introduction TEXT,
    status TEXT,
    is_profile_complete BOOLEAN,
    last_active_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    matches_count BIGINT,
    conversations_count BIGINT,
    messages_sent BIGINT,
    reports_filed BIGINT,
    reports_received BIGINT,
    blocks_made BIGINT,
    blocks_received BIGINT,
    is_admin BOOLEAN,
    admin_role TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.email,
        p.anonymous_display_name,
        p.introduction,
        p.status,
        p.is_profile_complete,
        p.last_active_at,
        p.created_at,
        (SELECT COUNT(*) FROM matches WHERE participant_a_id = p.id OR participant_b_id = p.id) AS matches_count,
        (SELECT COUNT(*) FROM conversations WHERE participant_a_id = p.id OR participant_b_id = p.id) AS conversations_count,
        (SELECT COUNT(*) FROM messages WHERE sender_id = p.id) AS messages_sent,
        (SELECT COUNT(*) FROM reports WHERE reporter_id = p.id) AS reports_filed,
        (SELECT COUNT(*) FROM reports WHERE reported_id = p.id) AS reports_received,
        (SELECT COUNT(*) FROM blocks WHERE blocker_id = p.id) AS blocks_made,
        (SELECT COUNT(*) FROM blocks WHERE blocked_id = p.id) AS blocks_received,
        CASE WHEN au.user_id IS NOT NULL THEN TRUE ELSE FALSE END AS is_admin,
        au.role AS admin_role
    FROM participants p
    LEFT JOIN admin_users au ON au.user_id = p.id
    WHERE p.id = get_participant_admin_details.p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_participant_admin_details(UUID) TO authenticated;

-- Search participants for admin
CREATE OR REPLACE FUNCTION search_participants_admin(
    p_query TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
    id UUID,
    email TEXT,
    anonymous_display_name TEXT,
    status TEXT,
    is_profile_complete BOOLEAN,
    created_at TIMESTAMPTZ,
    last_active_at TIMESTAMPTZ,
    matches_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.email,
        p.anonymous_display_name,
        p.status,
        p.is_profile_complete,
        p.created_at,
        p.last_active_at,
        (SELECT COUNT(*) FROM matches WHERE participant_a_id = p.id OR participant_b_id = p.id) AS matches_count
    FROM participants p
    WHERE (p_query IS NULL OR p.anonymous_display_name ILIKE '%' || p_query || '%' OR p.email ILIKE '%' || p_query || '%')
    AND (p_status IS NULL OR p.status = p_status)
    ORDER BY p.created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION search_participants_admin(TEXT, TEXT, INTEGER, INTEGER) TO authenticated;

-- ============================================
-- GRANTS
-- ============================================
GRANT SELECT ON admin_participant_stats TO authenticated;
GRANT SELECT ON admin_matching_stats TO authenticated;
GRANT SELECT ON admin_conversation_stats TO authenticated;
GRANT SELECT ON admin_report_stats TO authenticated;
GRANT SELECT ON admin_message_stats TO authenticated;
GRANT SELECT ON admin_block_stats TO authenticated;
GRANT SELECT ON admin_settings TO authenticated;
GRANT SELECT ON system_announcements TO authenticated;

GRANT ALL ON admin_settings TO service_role;
GRANT ALL ON system_announcements TO service_role;