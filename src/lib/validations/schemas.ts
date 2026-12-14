import { z } from "zod";

/**
 * AH Valentine's 2027 — Zod Validation Schemas
 * All form and API validation schemas
 */

// ============================================================
// AUTH SCHEMAS
// ============================================================

export const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens")
    .trim(),
  email: z
    .string()
    .email("Please enter a valid email address")
    .max(254, "Email is too long")
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password is too long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  confirmPassword: z.string(),
  agreeToRules: z.boolean().refine((val) => val === true, {
    message: "You must agree to the event rules",
  }),
  confirmEligibility: z.boolean().refine((val) => val === true, {
    message: "You must confirm you meet eligibility requirements",
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: z.string().min(1, "Enter your email or username").max(254).trim(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address").toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password is too long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// ============================================================
// PROFILE SCHEMAS
// ============================================================

export const profileSchema = z.object({
  anonymous_display_name: z
    .string()
    .min(2, "Display name must be at least 2 characters")
    .max(50, "Display name must be at most 50 characters")
    .regex(/^[a-zA-Z0-9\s'-]+$/, "Display name can only contain letters, numbers, spaces, hyphens, and apostrophes")
    .trim(),
  introduction: z
    .string()
    .max(500, "Introduction must be at most 500 characters")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? undefined : val)),
});

// ============================================================
// MATCHING SCHEMAS
// ============================================================

export const chatRequestSchema = z.object({
  match_id: z.string().min(1, "Invalid match ID"),
  message: z
    .string()
    .max(500, "Message must be at most 500 characters")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? undefined : val)),
});

export const respondToChatRequestSchema = z.object({
  chat_request_id: z.string().min(1, "Invalid chat request ID"),
  action: z.enum(["accept", "decline"]),
});

// ============================================================
// MESSAGING SCHEMAS
// ============================================================

export const sendMessageSchema = z.object({
  conversation_id: z.string().min(1, "Invalid conversation ID"),
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(4000, "Message must be at most 4000 characters")
    .trim(),
});

export const updateMessageStatusSchema = z.object({
  message_id: z.string().min(1, "Invalid message ID"),
  status: z.enum(["delivered", "read"]),
});

// ============================================================
// IDENTITY REVEAL SCHEMAS
// ============================================================

export const requestIdentityRevealSchema = z.object({
  match_id: z.string().min(1, "Invalid match ID"),
});

export const respondToIdentityRevealSchema = z.object({
  identity_reveal_id: z.string().min(1, "Invalid identity reveal ID"),
  action: z.enum(["accept", "decline"]),
});

export const withdrawIdentityRevealSchema = z.object({
  identity_reveal_id: z.string().min(1, "Invalid identity reveal ID"),
});

// ============================================================
// SAFETY SCHEMAS
// ============================================================

export const blockSchema = z.object({
  blocked_id: z.string().min(1, "Invalid participant ID"),
  reason: z
    .string()
    .max(500, "Reason must be at most 500 characters")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? undefined : val)),
});

export const unblockSchema = z.object({
  block_id: z.string().min(1, "Invalid block ID"),
});

export const reportSchema = z.object({
  reported_id: z.string().min(1, "Invalid participant ID"),
  match_id: z.string().min(1, "Invalid match ID").optional(),
  conversation_id: z.string().min(1, "Invalid conversation ID").optional(),
  category: z.enum([
    "harassment",
    "inappropriate_behaviour",
    "impersonation",
    "threats",
    "spam",
    "other",
  ]),
  description: z
    .string()
    .max(2000, "Description must be at most 2000 characters")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? undefined : val)),
}).refine(
  (data) => data.match_id || data.conversation_id,
  {
    message: "Either match_id or conversation_id is required",
    path: ["match_id"],
  }
);

// ============================================================
// ADMIN SCHEMAS
// ============================================================

export const adminActionSchema = z.object({
  report_id: z.string().min(1, "Invalid report ID"),
  action_type: z.enum(["warning", "suspension", "ban", "content_removal", "account_reinstatement"]),
  target_user_id: z.string().min(1, "Invalid user ID").optional(),
  reason: z.string().min(1, "Reason is required").max(1000, "Reason must be at most 1000 characters"),
  expires_at: z.iso.datetime().optional(),
});

export const eventSettingsSchema = z.object({
  event_name: z.string().min(1, "Event name is required").max(100, "Event name too long"),
  event_description: z.string().max(2000, "Description too long").optional(),
  registration_open: z.boolean(),
  registration_closes_at: z.iso.datetime().optional().nullable(),
  matching_open: z.boolean(),
  matching_closes_at: z.iso.datetime().optional().nullable(),
  minimum_age: z.number().int().min(13, "Minimum age must be at least 13").max(100, "Invalid age"),
  max_participants: z.number().int().min(1, "Must be at least 1").max(100000, "Too many participants").optional().nullable(),
});

export const matchingRoundSchema = z.object({
  round_number: z.number().int().min(1, "Round number must be at least 1"),
});

export const inviteAdminSchema = z.object({
  email: z.string().email("Please enter a valid email address").toLowerCase().trim(),
  role: z.enum(["admin", "super_admin"]),
  permissions: z.record(z.string(), z.unknown()).optional(),
});

// ============================================================
// QUERY/PAGINATION SCHEMAS
// ============================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
  sort_by: z.string().optional(),
  sort_order: z.enum(["asc", "desc"]).default("desc"),
});

export const participantFilterSchema = paginationSchema.extend({
  search: z.string().optional(),
  is_eligible: z.coerce.boolean().optional(),
  is_verified: z.coerce.boolean().optional(),
  suspended: z.coerce.boolean().optional(),
  has_match: z.coerce.boolean().optional(),
});

export const matchFilterSchema = paginationSchema.extend({
  round_id: z.string().min(1, ).optional(),
  status: z.enum(["pending", "active", "completed", "withdrawn", "cancelled"]).optional(),
});

export const reportFilterSchema = paginationSchema.extend({
  status: z.enum(["pending", "investigating", "resolved", "dismissed"]).optional(),
  category: z.enum(["harassment", "inappropriate_behaviour", "impersonation", "threats", "spam", "other"]).optional(),
});

// ============================================================
// TYPE EXPORTS
// ============================================================

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type RespondToChatRequestInput = z.infer<typeof respondToChatRequestSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateMessageStatusInput = z.infer<typeof updateMessageStatusSchema>;
export type RequestIdentityRevealInput = z.infer<typeof requestIdentityRevealSchema>;
export type RespondToIdentityRevealInput = z.infer<typeof respondToIdentityRevealSchema>;
export type WithdrawIdentityRevealInput = z.infer<typeof withdrawIdentityRevealSchema>;
export type BlockInput = z.infer<typeof blockSchema>;
export type UnblockInput = z.infer<typeof unblockSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
export type AdminActionInput = z.infer<typeof adminActionSchema>;
export type EventSettingsInput = z.infer<typeof eventSettingsSchema>;
export type MatchingRoundInput = z.infer<typeof matchingRoundSchema>;
export type InviteAdminInput = z.infer<typeof inviteAdminSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type ParticipantFilterInput = z.infer<typeof participantFilterSchema>;
export type MatchFilterInput = z.infer<typeof matchFilterSchema>;
export type ReportFilterInput = z.infer<typeof reportFilterSchema>;