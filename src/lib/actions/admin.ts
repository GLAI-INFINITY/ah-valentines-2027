"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const updateUserRoleSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["admin", "moderator", "super_admin"]),
});

const updateParticipantStatusSchema = z.object({
  participant_id: z.string().uuid(),
  is_verified: z.boolean().optional(),
  is_eligible: z.boolean().optional(),
  suspended_at: z.string().datetime().nullable().optional(),
});

const resolveReportSchema = z.object({
  report_id: z.string().uuid(),
  action: z.enum(["dismiss", "warn", "suspend", "ban"]),
  resolution_notes: z.string().max(2000).optional(),
});

export async function getAdminStats() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Check admin access
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    const [
      { count: totalUsers },
      { count: totalProfiles },
      { count: verifiedProfiles },
      { count: eligibleProfiles },
      { count: totalMatches },
      { count: activeConversations },
      { count: pendingReports },
      { count: totalBlocks },
    ] = await Promise.all([
      supabase.from("auth.users").select("*", { count: "exact", head: true }),
      supabase.from("participant_profiles").select("*", { count: "exact", head: true }),
      supabase.from("participant_profiles").select("*", { count: "exact", head: true }).eq("is_verified", true),
      supabase.from("participant_profiles").select("*", { count: "exact", head: true }).eq("is_eligible", true),
      supabase.from("matches").select("*", { count: "exact", head: true }),
      supabase.from("conversations").select("*", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("blocks").select("*", { count: "exact", head: true }),
    ]);

    return {
      data: {
        totalUsers: totalUsers || 0,
        totalProfiles: totalProfiles || 0,
        verifiedProfiles: verifiedProfiles || 0,
        eligibleProfiles: eligibleProfiles || 0,
        totalMatches: totalMatches || 0,
        activeConversations: activeConversations || 0,
        pendingReports: pendingReports || 0,
        totalBlocks: totalBlocks || 0,
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to fetch admin stats:", error);
    return { error: "Failed to fetch admin stats" };
  }
}

export async function getAllParticipants(search?: string, status?: string, page = 1, limit = 20) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    let query = supabase
      .from("participant_profiles")
      .select(`
        *,
        user:auth.users!participant_profiles_user_id_fkey(email, created_at, last_sign_in_at)
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (search) {
      query = query.ilike("anonymous_display_name", `%${search}%`);
    }

    if (status === "verified") {
      query = query.eq("is_verified", true);
    } else if (status === "unverified") {
      query = query.eq("is_verified", false);
    } else if (status === "eligible") {
      query = query.eq("is_eligible", true);
    } else if (status === "suspended") {
      query = query.not("suspended_at", "is", null);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: {
        participants: data || [],
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to fetch participants:", error);
    return { error: "Failed to fetch participants" };
  }
}

export async function updateParticipantStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  const participantId = formData.get("participant_id") as string;
  const isVerified = formData.get("is_verified");
  const isEligible = formData.get("is_eligible");
  const suspendedAt = formData.get("suspended_at");

  const result = updateParticipantStatusSchema.safeParse({
    participant_id: participantId,
    is_verified: isVerified === "true" ? true : isVerified === "false" ? false : undefined,
    is_eligible: isEligible === "true" ? true : isEligible === "false" ? false : undefined,
    suspended_at: suspendedAt === "" ? null : suspendedAt || undefined,
  });

  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    const updateData: Record<string, unknown> = {};
    if (result.data.is_verified !== undefined) updateData.is_verified = result.data.is_verified;
    if (result.data.is_eligible !== undefined) updateData.is_eligible = result.data.is_eligible;
    if (result.data.suspended_at !== undefined) updateData.suspended_at = result.data.suspended_at;

    const { error } = await supabase
      .from("participant_profiles")
      .update(updateData)
      .eq("id", participantId);

    if (error) throw error;

    revalidatePath("/admin/participants");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to update participant status:", error);
    return { error: "Failed to update participant status" };
  }
}

export async function getAllReports(status?: string, page = 1, limit = 20) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "moderator", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    let query = supabase
      .from("reports")
      .select(`
        *,
        reporter:participant_profiles!reports_reporter_id_fkey(anonymous_display_name, anonymous_identifier),
        reported:participant_profiles!reports_reported_id_fkey(anonymous_display_name, anonymous_identifier),
        conversation:conversations(id)
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: {
        reports: data || [],
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to fetch reports:", error);
    return { error: "Failed to fetch reports" };
  }
}

export async function resolveReport(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "moderator", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  const reportId = formData.get("report_id") as string;
  const action = formData.get("action") as "dismiss" | "warn" | "suspend" | "ban";
  const resolutionNotes = formData.get("resolution_notes") as string | null;

  const result = resolveReportSchema.safeParse({
    report_id: reportId,
    action,
    resolution_notes: resolutionNotes || undefined
  });

  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    const { data: report, error: reportError } = await supabase
      .from("reports")
      .select("*")
      .eq("id", reportId)
      .single();

    if (reportError || !report) {
      return { error: "Report not found" };
    }

    // Update report status
    await supabase
      .from("reports")
      .update({
        status: "resolved",
        resolved_by: user.id,
        resolved_at: new Date().toISOString(),
        resolution_action: action,
        resolution_notes: resolutionNotes || null,
      })
      .eq("id", reportId);

    // Take action on reported user if needed
    if (action === "suspend" || action === "ban") {
      const suspendedAt = action === "ban" ? new Date().toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      await supabase
        .from("participant_profiles")
        .update({ suspended_at: suspendedAt, is_eligible: false })
        .eq("id", report.reported_id);
    }

    revalidatePath("/admin/reports");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to resolve report:", error);
    return { error: "Failed to resolve report" };
  }
}

export async function getAllConversations(status?: string, page = 1, limit = 20) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    let query = supabase
      .from("conversations")
      .select(`
        *,
        participant_a:participant_profiles!conversations_participant_a_id_fkey(anonymous_display_name, anonymous_identifier),
        participant_b:participant_profiles!conversations_participant_b_id_fkey(anonymous_display_name, anonymous_identifier),
        last_message:messages!conversations_last_message_id_fkey(content, created_at)
      `, { count: "exact" })
      .order("updated_at", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: {
        conversations: data || [],
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    return { error: "Failed to fetch conversations" };
  }
}

export async function getAllMatches(roundId?: string, page = 1, limit = 20) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    let query = supabase
      .from("matches")
      .select(`
        *,
        participant_a:participant_profiles!matches_participant_a_id_fkey(anonymous_display_name, anonymous_identifier),
        participant_b:participant_profiles!matches_participant_b_id_fkey(anonymous_display_name, anonymous_identifier),
        round:matching_rounds(round_number)
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (roundId) {
      query = query.eq("round_id", roundId);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: {
        matches: data || [],
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to fetch matches:", error);
    return { error: "Failed to fetch matches" };
  }
}

export async function getMatchingRounds() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  try {
    const { data, error } = await supabase
      .from("matching_rounds")
      .select("*")
      .order("round_number", { ascending: false });

    if (error) throw error;

    return { data, error: null };
  } catch (error) {
    console.error("Failed to fetch matching rounds:", error);
    return { error: "Failed to fetch matching rounds" };
  }
}