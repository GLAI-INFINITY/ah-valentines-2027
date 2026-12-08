"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const endConversationSchema = z.object({
  conversation_id: z.string().uuid(),
  reason: z.string().max(500).optional(),
});

const blockUserSchema = z.object({
  blocked_user_id: z.string().uuid(),
  reason: z.string().max(500).optional(),
});

const reportUserSchema = z.object({
  reported_user_id: z.string().uuid(),
  conversation_id: z.string().uuid().optional(),
  reason: z.string().min(10).max(2000),
  category: z.enum(["harassment", "inappropriate_content", "spam", "fake_profile", "safety_concern", "other"]),
});

export async function endConversation(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const conversationId = formData.get("conversation_id") as string;
  const reason = formData.get("reason") as string | null;

  const result = endConversationSchema.safeParse({ conversation_id: conversationId, reason: reason || undefined });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    // Verify conversation exists and user is part of it
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("id, participant_a_id, participant_b_id, status")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      return { error: "Conversation not found" };
    }

    const isParticipantA = conversation.participant_a_id === profile.id;
    const isParticipantB = conversation.participant_b_id === profile.id;

    if (!isParticipantA && !isParticipantB) {
      return { error: "You are not part of this conversation" };
    }

    if (conversation.status !== "active") {
      return { error: "Conversation is not active" };
    }

    const otherParticipantId = isParticipantA ? conversation.participant_b_id : conversation.participant_a_id;

    // End conversation
    const { error } = await supabase
      .from("conversations")
      .update({
        status: "ended",
        ended_at: new Date().toISOString(),
        ended_by: profile.id,
        end_reason: reason || null,
      })
      .eq("id", conversationId);

    if (error) throw error;

    // Notify other participant
    await supabase.from("notifications").insert({
      user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", otherParticipantId).single()).data?.user_id,
      type: "conversation_ended",
      title: "Conversation Ended",
      body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} ended the conversation.`,
      reference_id: conversationId,
      reference_type: "conversation",
    });

    revalidatePath("/messages");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to end conversation:", error);
    return { error: "Failed to end conversation" };
  }
}

export async function blockUser(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const blockedUserId = formData.get("blocked_user_id") as string;
  const reason = formData.get("reason") as string | null;

  const result = blockUserSchema.safeParse({ blocked_user_id: blockedUserId, reason: reason || undefined });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  if (blockedUserId === profile.id) {
    return { error: "You cannot block yourself" };
  }

  try {
    // Check if already blocked
    const { data: existingBlock } = await supabase
      .from("blocks")
      .select("id")
      .eq("blocker_id", profile.id)
      .eq("blocked_id", blockedUserId)
      .single();

    if (existingBlock) {
      return { error: "User already blocked" };
    }

    // Create block
    const { error } = await supabase
      .from("blocks")
      .insert({
        blocker_id: profile.id,
        blocked_id: blockedUserId,
        reason: reason || null,
      });

    if (error) throw error;

    // End any active conversations between them
    await supabase
      .from("conversations")
      .update({
        status: "ended",
        ended_at: new Date().toISOString(),
        ended_by: profile.id,
        end_reason: "User blocked",
      })
      .or(`and(participant_a_id.eq.${profile.id},participant_b_id.eq.${blockedUserId}),and(participant_a_id.eq.${blockedUserId},participant_b_id.eq.${profile.id})`)
      .eq("status", "active");

    // Decline any pending chat requests
    await supabase
      .from("chat_requests")
      .update({ status: "declined", responded_at: new Date().toISOString() })
      .or(`and(requester_id.eq.${profile.id},recipient_id.eq.${blockedUserId}),and(requester_id.eq.${blockedUserId},recipient_id.eq.${profile.id})`)
      .eq("status", "pending");

    // Decline any pending identity reveals
    await supabase
      .from("identity_reveal_requests")
      .update({ status: "declined", responded_at: new Date().toISOString() })
      .or(`and(requester_id.eq.${profile.id},recipient_id.eq.${blockedUserId}),and(requester_id.eq.${blockedUserId},recipient_id.eq.${profile.id})`)
      .eq("status", "pending");

    revalidatePath("/messages");
    revalidatePath("/settings");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to block user:", error);
    return { error: "Failed to block user" };
  }
}

export async function unblockUser(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const blockedUserId = formData.get("blocked_user_id") as string;

  try {
    const { error } = await supabase
      .from("blocks")
      .delete()
      .eq("blocker_id", profile.id)
      .eq("blocked_id", blockedUserId);

    if (error) throw error;

    revalidatePath("/settings");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to unblock user:", error);
    return { error: "Failed to unblock user" };
  }
}

export async function reportUser(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const reportedUserId = formData.get("reported_user_id") as string;
  const conversationId = formData.get("conversation_id") as string | null;
  const reason = formData.get("reason") as string;
  const category = formData.get("category") as string;

  const result = reportUserSchema.safeParse({
    reported_user_id: reportedUserId,
    conversation_id: conversationId || undefined,
    reason,
    category
  });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  if (reportedUserId === profile.id) {
    return { error: "You cannot report yourself" };
  }

  try {
    // Create report
    const { error } = await supabase
      .from("reports")
      .insert({
        reporter_id: profile.id,
        reported_id: reportedUserId,
        conversation_id: conversationId || null,
        reason,
        category,
        status: "pending",
      });

    if (error) throw error;

    revalidatePath("/messages");
    revalidatePath("/settings");

    return { data: { success: true }, error: null };
  } catch (error) {
    console.error("Failed to report user:", error);
    return { error: "Failed to submit report" };
  }
}

export async function getBlockedUsers() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const { data, error } = await supabase
    .from("blocks")
    .select(`
      *,
      blocked:participant_profiles!blocks_blocked_id_fkey(
        id, anonymous_display_name, anonymous_identifier
      )
    `)
    .eq("blocker_id", profile.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return { data: data || [], error: null };
}