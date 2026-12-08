-- AH Valentine's 2027 - Realtime Configuration
-- Run this after 002_rls_policies.sql

-- ============================================
-- ENABLE REALTIME FOR TABLES
-- ============================================

-- Enable realtime publication for tables that need live updates
ALTER PUBLICATION supabase_realtime ADD TABLE chat_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE identity_reveal_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE matches;

-- ============================================
-- REALTIME RLS POLICIES (Additional)
-- ============================================
-- Realtime uses the same RLS policies as regular queries
-- No additional policies needed - subscribers only receive changes they're authorized to see

-- ============================================
-- REALTIME FILTERS (Optional - for performance)
-- ============================================
-- You can create filtered publications for specific use cases
-- Example: Only publish chat requests for the current user
-- This is handled client-side via Supabase Realtime subscription filters

-- ============================================
-- VERIFY REALTIME SETUP
-- ============================================
-- Check which tables are in the realtime publication:
-- SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';

-- Expected output should include:
-- chat_requests
-- conversations
-- messages
-- identity_reveal_requests
-- notifications
-- matches