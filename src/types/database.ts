/**
 * AH Valentine's 2027 — Database Types
 * Generated from Supabase schema
 */

export type UserRole = 'participant' | 'admin' | 'super_admin';
export type MatchStatus = 'pending' | 'active' | 'completed' | 'withdrawn' | 'cancelled';
export type ChatRequestStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type ConversationStatus = 'active' | 'ended' | 'blocked';
export type MessageStatus = 'sent' | 'delivered' | 'read';
export type IdentityRevealStatus = 'pending' | 'mutual_consent' | 'declined' | 'withdrawn';
export type BlockStatus = 'active' | 'removed';
export type ReportStatus = 'pending' | 'investigating' | 'resolved' | 'dismissed';
export type ReportCategory = 'harassment' | 'inappropriate_behaviour' | 'impersonation' | 'threats' | 'spam' | 'other';
export type ModerationActionType = 'warning' | 'suspension' | 'ban' | 'content_removal' | 'account_reinstatement';
export type NotificationType =
  | 'match_found'
  | 'chat_request_received'
  | 'chat_request_accepted'
  | 'chat_request_declined'
  | 'new_message'
  | 'identity_reveal_requested'
  | 'identity_reveal_accepted'
  | 'identity_reveal_declined'
  | 'conversation_ended'
  | 'report_submitted'
  | 'report_resolved'
  | 'account_suspended'
  | 'account_reinstated';

export interface EventSettings {
  id: string;
  event_name: string;
  event_description: string | null;
  registration_open: boolean;
  registration_closes_at: string | null;
  matching_open: boolean;
  matching_closes_at: string | null;
  minimum_age: number;
  max_participants: number | null;
  created_at: string;
  updated_at: string;
}

export interface ParticipantProfile {
  id: string;
  user_id: string;
  anonymous_display_name: string;
  anonymous_identifier: string;
  introduction: string | null;
  is_eligible: boolean;
  is_verified: boolean;
  withdrawal_requested_at: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface MatchingRound {
  id: string;
  round_number: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  initiated_by: string | null;
  started_at: string | null;
  completed_at: string | null;
  total_participants: number;
  matched_pairs: number;
  unmatched_participants: number;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  round_id: string;
  participant_a_id: string;
  participant_b_id: string;
  status: MatchStatus;
  matched_at: string;
  ended_at: string | null;
  ended_by: string | null;
  ended_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatRequest {
  id: string;
  match_id: string;
  requester_id: string;
  recipient_id: string;
  status: ChatRequestStatus;
  message: string | null;
  requested_at: string;
  responded_at: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  match_id: string;
  chat_request_id: string;
  participant_a_id: string;
  participant_b_id: string;
  status: ConversationStatus;
  started_at: string;
  ended_at: string | null;
  ended_by: string | null;
  ended_reason: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  status: MessageStatus;
  sent_at: string;
  delivered_at: string | null;
  read_at: string | null;
  created_at: string;
}

export interface IdentityReveal {
  id: string;
  match_id: string;
  initiator_id: string;
  recipient_id: string;
  status: IdentityRevealStatus;
  initiator_consented_at: string;
  recipient_consented_at: string | null;
  recipient_declined_at: string | null;
  completed_at: string | null;
  withdrawn_at: string | null;
  withdrawn_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  status: BlockStatus;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_id: string;
  match_id: string | null;
  conversation_id: string | null;
  category: ReportCategory;
  description: string | null;
  status: ReportStatus;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModerationAction {
  id: string;
  report_id: string;
  admin_id: string;
  action_type: ModerationActionType;
  target_user_id: string | null;
  reason: string;
  expires_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  reference_id: string | null;
  reference_type: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface AdminUser {
  id: string;
  user_id: string;
  role: UserRole;
  permissions: Record<string, unknown>;
  invited_by: string | null;
  invited_at: string;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// COMPOSITE TYPES (with relations)
// ============================================================

export interface MatchWithParticipants extends Match {
  participant_a: ParticipantProfile;
  participant_b: ParticipantProfile;
  round: MatchingRound;
}

export interface ChatRequestWithDetails extends ChatRequest {
  requester: ParticipantProfile;
  recipient: ParticipantProfile;
  match: Match;
}

export interface ConversationWithDetails extends Conversation {
  participant_a: ParticipantProfile;
  participant_b: ParticipantProfile;
  match: Match;
  last_message: Message | null;
  unread_count: number;
}

export interface MessageWithSender extends Message {
  sender: ParticipantProfile;
}

export interface IdentityRevealWithDetails extends IdentityReveal {
  initiator: ParticipantProfile;
  recipient: ParticipantProfile;
  match: Match;
}

export interface ReportWithDetails extends Report {
  reporter: ParticipantProfile;
  reported: ParticipantProfile;
  match: Match | null;
  conversation: Conversation | null;
  moderation_actions: ModerationAction[];
}

export interface NotificationWithReference extends Notification {
  reference?: Match | Conversation | Report | IdentityReveal;
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================================
// FORM VALIDATION TYPES (Zod schemas will use these)
// ============================================================

export interface RegisterFormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeToRules: boolean;
  confirmEligibility: boolean;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

export interface ProfileFormData {
  anonymous_display_name: string;
  introduction: string;
}

export interface ChatRequestFormData {
  match_id: string;
  message?: string;
}

export interface MessageFormData {
  conversation_id: string;
  content: string;
}

export interface IdentityRevealFormData {
  match_id: string;
}

export interface BlockFormData {
  blocked_id: string;
  reason?: string;
}

export interface ReportFormData {
  reported_id: string;
  match_id?: string;
  conversation_id?: string;
  category: ReportCategory;
  description?: string;
}

export interface AdminActionFormData {
  report_id: string;
  action_type: ModerationActionType;
  target_user_id?: string;
  reason: string;
  expires_at?: string;
}

export interface EventSettingsFormData {
  event_name: string;
  event_description?: string;
  registration_open: boolean;
  registration_closes_at?: string;
  matching_open: boolean;
  matching_closes_at?: string;
  minimum_age: number;
  max_participants?: number;
}