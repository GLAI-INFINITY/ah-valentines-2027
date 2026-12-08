/**
 * AH Valentine's 2027 — Application Constants
 */

// ============================================================
// EVENT CONSTANTS
// ============================================================

export const EVENT_NAME = "AH Valentine's 2027";
export const EVENT_TAGLINE = "Some connections begin with a mystery.";
export const EVENT_DESCRIPTION =
  "Meet someone new this Valentine's. Connect anonymously, discover a connection, and reveal only when you're both ready.";

export const MIN_PARTICIPANT_AGE = 18;
export const MAX_USERNAME_LENGTH = 30;
export const MIN_USERNAME_LENGTH = 3;
export const MAX_INTRODUCTION_LENGTH = 500;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_CHAT_REQUEST_MESSAGE_LENGTH = 500;
export const MAX_REPORT_DESCRIPTION_LENGTH = 2000;
export const MAX_BLOCK_REASON_LENGTH = 500;
export const MAX_ADMIN_REASON_LENGTH = 1000;

// ============================================================
// TIMEOUTS & EXPIRATION
// ============================================================

export const CHAT_REQUEST_EXPIRY_DAYS = 7;
export const MATCHING_ROUND_TIMEOUT_MINUTES = 30;
export const SESSION_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
export const NOTIFICATION_POLL_INTERVAL_MS = 30 * 1000; // 30 seconds

// ============================================================
// PAGINATION
// ============================================================

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const ADMIN_DEFAULT_PAGE_SIZE = 50;

// ============================================================
// ANONYMOUS IDENTIFIER
// ============================================================

export const ANONYMOUS_ID_PREFIX = "AH-2027-";
export const ANONYMOUS_ID_LENGTH = 6; // Characters after prefix

// ============================================================
// REPORT CATEGORIES
// ============================================================

export const REPORT_CATEGORIES = [
  { value: "harassment", label: "Harassment", description: "Persistent unwanted contact or behavior" },
  { value: "inappropriate_behaviour", label: "Inappropriate Behaviour", description: "Offensive, explicit, or unsuitable content" },
  { value: "impersonation", label: "Impersonation", description: "Pretending to be someone else" },
  { value: "threats", label: "Threats", description: "Threats of harm or violence" },
  { value: "spam", label: "Spam", description: "Unwanted promotional or repetitive messages" },
  { value: "other", label: "Other Safety Concern", description: "Any other safety issue not listed above" },
] as const;

export type ReportCategoryValue = (typeof REPORT_CATEGORIES)[number]["value"];

// ============================================================
// MODERATION ACTIONS
// ============================================================

export const MODERATION_ACTIONS = [
  { value: "warning", label: "Warning", description: "Formal warning issued to participant" },
  { value: "suspension", label: "Suspension", description: "Temporary account suspension" },
  { value: "ban", label: "Ban", description: "Permanent account ban" },
  { value: "content_removal", label: "Content Removal", description: "Remove specific messages or content" },
  { value: "account_reinstatement", label: "Account Reinstatement", description: "Restore suspended/banned account" },
] as const;

export type ModerationActionValue = (typeof MODERATION_ACTIONS)[number]["value"];

// ============================================================
// MATCH STATUSES
// ============================================================

export const MATCH_STATUSES = [
  { value: "pending", label: "Pending", description: "Match created but not yet active" },
  { value: "active", label: "Active", description: "Match is active and participants can communicate" },
  { value: "completed", label: "Completed", description: "Match completed (identity revealed or event ended)" },
  { value: "withdrawn", label: "Withdrawn", description: "One participant withdrew from the match" },
  { value: "cancelled", label: "Cancelled", description: "Match cancelled by administrator" },
] as const;

export type MatchStatusValue = (typeof MATCH_STATUSES)[number]["value"];

// ============================================================
// CHAT REQUEST STATUSES
// ============================================================

export const CHAT_REQUEST_STATUSES = [
  { value: "pending", label: "Pending", description: "Awaiting recipient response" },
  { value: "accepted", label: "Accepted", description: "Recipient accepted, conversation started" },
  { value: "declined", label: "Declined", description: "Recipient declined the request" },
  { value: "expired", label: "Expired", description: "Request expired without response" },
] as const;

export type ChatRequestStatusValue = (typeof CHAT_REQUEST_STATUSES)[number]["value"];

// ============================================================
// CONVERSATION STATUSES
// ============================================================

export const CONVERSATION_STATUSES = [
  { value: "active", label: "Active", description: "Conversation is ongoing" },
  { value: "ended", label: "Ended", description: "Conversation ended by a participant" },
  { value: "blocked", label: "Blocked", description: "Conversation blocked due to safety action" },
] as const;

export type ConversationStatusValue = (typeof CONVERSATION_STATUSES)[number]["value"];

// ============================================================
// IDENTITY REVEAL STATUSES
// ============================================================

export const IDENTITY_REVEAL_STATUSES = [
  { value: "pending", label: "Pending", description: "Awaiting other participant's response" },
  { value: "mutual_consent", label: "Mutual Consent", description: "Both participants agreed, identities revealed" },
  { value: "declined", label: "Declined", description: "Other participant declined the request" },
  { value: "withdrawn", label: "Withdrawn", description: "Initiator withdrew the request" },
] as const;

export type IdentityRevealStatusValue = (typeof IDENTITY_REVEAL_STATUSES)[number]["value"];

// ============================================================
// NOTIFICATION TYPES
// ============================================================

export const NOTIFICATION_TYPES = {
  match_found: { title: "New Match!", icon: "heart" },
  chat_request_received: { title: "Chat Request", icon: "message-circle" },
  chat_request_accepted: { title: "Request Accepted", icon: "check-circle" },
  chat_request_declined: { title: "Request Declined", icon: "x-circle" },
  new_message: { title: "New Message", icon: "message-square" },
  identity_reveal_requested: { title: "Identity Reveal Requested", icon: "user-check" },
  identity_reveal_accepted: { title: "Identity Revealed!", icon: "unlock" },
  identity_reveal_declined: { title: "Identity Reveal Declined", icon: "lock" },
  conversation_ended: { title: "Conversation Ended", icon: "archive" },
  report_submitted: { title: "Report Submitted", icon: "flag" },
  report_resolved: { title: "Report Resolved", icon: "shield-check" },
  account_suspended: { title: "Account Suspended", icon: "user-x" },
  account_reinstated: { title: "Account Reinstated", icon: "user-plus" },
} as const;

// ============================================================
// ROUTES
// ============================================================

export const ROUTES = {
  // Public
  home: "/",
  login: "/auth/login",
  register: "/auth/register",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  verifyEmail: "/auth/verify-email",

  // Participant (protected)
  dashboard: "/dashboard",
  matching: "/matching",
  messages: "/messages",
  messagesConversation: (conversationId: string) => `/messages/${conversationId}`,
  profile: "/profile",
  settings: "/settings",

  // Admin (protected)
  admin: "/admin",
  adminDashboard: "/admin",
  adminParticipants: "/admin/participants",
  adminMatches: "/admin/matches",
  adminReports: "/admin/reports",
  adminSettings: "/admin/settings",
  adminAuditLogs: "/admin/audit-logs",
} as const;

// ============================================================
// API ROUTES
// ============================================================

export const API_ROUTES = {
  auth: {
    register: "/api/auth/register",
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    forgotPassword: "/api/auth/forgot-password",
    resetPassword: "/api/auth/reset-password",
    verifyEmail: "/api/auth/verify-email",
    me: "/api/auth/me",
  },
  participant: {
    profile: "/api/participant/profile",
    matches: "/api/participant/matches",
    chatRequests: "/api/participant/chat-requests",
    conversations: "/api/participant/conversations",
    messages: "/api/participant/messages",
    identityReveal: "/api/participant/identity-reveal",
    blocks: "/api/participant/blocks",
    reports: "/api/participant/reports",
    notifications: "/api/participant/notifications",
  },
  admin: {
    participants: "/api/admin/participants",
    matches: "/api/admin/matches",
    matchingRounds: "/api/admin/matching-rounds",
    reports: "/api/admin/reports",
    moderation: "/api/admin/moderation",
    settings: "/api/admin/settings",
    auditLogs: "/api/admin/audit-logs",
  },
} as const;

// ============================================================
// ERROR CODES
// ============================================================

export const ERROR_CODES = {
  // Auth
  AUTH_INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS",
  AUTH_EMAIL_NOT_VERIFIED: "AUTH_EMAIL_NOT_VERIFIED",
  AUTH_SESSION_EXPIRED: "AUTH_SESSION_EXPIRED",
  AUTH_UNAUTHORIZED: "AUTH_UNAUTHORIZED",
  AUTH_FORBIDDEN: "AUTH_FORBIDDEN",

  // Validation
  VALIDATION_ERROR: "VALIDATION_ERROR",
  DUPLICATE_USERNAME: "DUPLICATE_USERNAME",
  DUPLICATE_EMAIL: "DUPLICATE_EMAIL",

  // Matching
  MATCHING_NOT_OPEN: "MATCHING_NOT_OPEN",
  MATCHING_ALREADY_MATCHED: "MATCHING_ALREADY_MATCHED",
  MATCHING_NO_ELIGIBLE_PARTICIPANTS: "MATCHING_NO_ELIGIBLE_PARTICIPANTS",
  MATCHING_SELF_MATCH: "MATCHING_SELF_MATCH",
  MATCHING_DUPLICATE_PAIR: "MATCHING_DUPLICATE_PAIR",
  MATCHING_PARTICIPANT_BLOCKED: "MATCHING_PARTICIPANT_BLOCKED",
  MATCHING_PARTICIPANT_SUSPENDED: "MATCHING_PARTICIPANT_SUSPENDED",

  // Chat Requests
  CHAT_REQUEST_NOT_FOUND: "CHAT_REQUEST_NOT_FOUND",
  CHAT_REQUEST_ALREADY_RESPONDED: "CHAT_REQUEST_ALREADY_RESPONDED",
  CHAT_REQUEST_EXPIRED: "CHAT_REQUEST_EXPIRED",
  CHAT_REQUEST_NOT_MATCHED: "CHAT_REQUEST_NOT_MATCHED",
  CHAT_REQUEST_BLOCKED: "CHAT_REQUEST_BLOCKED",

  // Conversations
  CONVERSATION_NOT_FOUND: "CONVERSATION_NOT_FOUND",
  CONVERSATION_NOT_PARTICIPANT: "CONVERSATION_NOT_PARTICIPANT",
  CONVERSATION_ENDED: "CONVERSATION_ENDED",
  CONVERSATION_BLOCKED: "CONVERSATION_BLOCKED",

  // Messages
  MESSAGE_NOT_FOUND: "MESSAGE_NOT_FOUND",
  MESSAGE_NOT_SENDER: "MESSAGE_NOT_SENDER",
  MESSAGE_TOO_LONG: "MESSAGE_TOO_LONG",
  MESSAGE_EMPTY: "MESSAGE_EMPTY",

  // Identity Reveal
  IDENTITY_REVEAL_NOT_FOUND: "IDENTITY_REVEAL_NOT_FOUND",
  IDENTITY_REVEAL_NOT_PARTICIPANT: "IDENTITY_REVEAL_NOT_PARTICIPANT",
  IDENTITY_REVEAL_ALREADY_COMPLETED: "IDENTITY_REVEAL_ALREADY_COMPLETED",
  IDENTITY_REVEAL_ALREADY_DECLINED: "IDENTITY_REVEAL_ALREADY_DECLINED",
  IDENTITY_REVEAL_WITHDRAWN: "IDENTITY_REVEAL_WITHDRAWN",
  IDENTITY_REVEAL_NOT_MUTUAL: "IDENTITY_REVEAL_NOT_MUTUAL",

  // Blocks
  BLOCK_SELF: "BLOCK_SELF",
  BLOCK_ALREADY_EXISTS: "BLOCK_ALREADY_EXISTS",
  BLOCK_NOT_FOUND: "BLOCK_NOT_FOUND",

  // Reports
  REPORT_NOT_FOUND: "REPORT_NOT_FOUND",
  REPORT_SELF: "REPORT_SELF",
  REPORT_ALREADY_EXISTS: "REPORT_ALREADY_EXISTS",

  // Admin
  ADMIN_NOT_FOUND: "ADMIN_NOT_FOUND",
  ADMIN_INSUFFICIENT_PERMISSIONS: "ADMIN_INSUFFICIENT_PERMISSIONS",
  ADMIN_ACTION_INVALID: "ADMIN_ACTION_INVALID",

  // General
  NOT_FOUND: "NOT_FOUND",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  RATE_LIMITED: "RATE_LIMITED",
} as const;

// ============================================================
// COOKIE NAMES
// ============================================================

export const COOKIE_NAMES = {
  theme: "ahv-theme",
  session: "sb-auth-token",
} as const;

// ============================================================
// LOCAL STORAGE KEYS
// ============================================================

export const STORAGE_KEYS = {
  theme: "ahv-theme",
  onboardingCompleted: "ahv-onboarding-completed",
  dismissedNotifications: "ahv-dismissed-notifications",
} as const;