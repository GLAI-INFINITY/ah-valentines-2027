"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const requestIdentityRevealSchema = z.object({
  conversation_id: z.string().uuid(),
  message: z.string().max(500).optional(),
});

const respondToIdentityRevealSchema = z.object({
  reveal_request_id: z.string().uuid(),
  action: z.enum(["accept", "decline"]),
});

export async function requestIdentityReveal(formData: FormData) {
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
  const message = formData.get("message") as string | null;

  const result = requestIdentityRevealSchema.safeParse({ conversation_id: conversationId, message: message || undefined });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    // Verify conversation exists and user is part of it
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("id, participant_a_id, participant_b_id, status, identity_reveal_status")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      return { error: "Conversation not found" };
    }

    if (conversation.status !== "active") {
      return { error: "Conversation is not active" };
    }

    const isParticipantA = conversation.participant_a_id === profile.id;
    const isParticipantB = conversation.participant_b_id === profile.id;

    if (!isParticipantA && !isParticipantB) {
      return { error: "You are not part of this conversation" };
    }

    // Check if identity reveal is already requested/accepted
    if (conversation.identity_reveal_status !== "none") {
      return { error: "Identity reveal already requested or completed" };
    }

    const recipientId = isParticipantA ? conversation.participant_b_id : conversation.participant_a_id;

    // Check if request already exists
    const { data: existingRequest } = await supabase
      .from("identity_reveal_requests")
      .select("id, status")
      .eq("conversation_id", conversationId)
      .eq("requester_id", profile.id)
      .single();

    if (existingRequest) {
      return { error: "Identity reveal request already sent for this conversation" };
    }

    // Create identity reveal request
    const { data, error } = await supabase
      .from("identity_reveal_requests")
      .insert({
        conversation_id: conversationId,
        requester_id: profile.id,
        recipient_id: recipientId,
        message: message || null,
        status: "pending",
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      })
      .select()
      .single();

    if (error) throw error;

    // Create notification for recipient
    await supabase.from("notifications").insert({
      user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", recipientId).single()).data?.user_id,
      type: "identity_reveal_request",
      title: "Identity Reveal Request",
      body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} wants to reveal identities`,
      reference_id: data.id,
      reference_type: "identity_reveal",
    });

    // Update conversation status
    await supabase
      .from("conversations")
      .update({ identity_reveal_status: "requested" })
      .eq("id", conversationId);

    revalidatePath("/messages");

    return { data, error: null };
  } catch (error) {
    console.error("Failed to request identity reveal:", error);
    return { error: "Failed to request identity reveal" };
  }
}

export async function respondToIdentityReveal(formData: FormData) {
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

  const revealRequestId = formData.get("reveal_request_id") as string;
  const action = formData.get("action") as "accept" | "decline";

  const result = respondToIdentityRevealSchema.safeParse({ reveal_request_id: revealRequestId, action });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    const { data: revealRequest, error: requestError } = await supabase
      .from("identity_reveal_requests")
      .select(`
        *,
        conversation:conversations(*)
      `)
      .eq("id", revealRequestId)
      .single();

    if (requestError || !revealRequest) {
      return { error: "Identity reveal request not found" };
    }

    if (revealRequest.recipient_id !== profile.id) {
      return { error: "Not authorized to respond to this request" };
    }

    if (revealRequest.status !== "pending") {
      return { error: "Request already responded to" };
    }

    if (action === "accept") {
      // Update reveal request
      await supabase
        .from("identity_reveal_requests")
        .update({ status: "accepted", responded_at: new Date().toISOString() })
        .eq("id", revealRequestId);

      // Update conversation with mutual reveal
      await supabase
        .from("conversations")
        .update({
          identity_reveal_status: "mutual",
          identity_revealed_at: new Date().toISOString(),
        })
        .eq("id", revealRequest.conversation_id);

      // Notify requester
      await supabase.from("notifications").insert({
        user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", revealRequest.requester_id).single()).data?.user_id,
        type: "identity_reveal_accepted",
        title: "Identity Reveal Accepted",
        body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} accepted the identity reveal! You can now see each other's real names.`,
        reference_id: revealRequest.conversation_id,
        reference_type: "conversation",
      });

      revalidatePath("/messages");

      return { data: { success: true }, error: null };
    } else {
      // Decline
      await supabase
        .from("identity_reveal_requests")
        .update({ status: "declined", responded_at: new Date().toISOString() })
        .eq("id", revealRequestId);

      // Update conversation status back to none
      await supabase
        .from("conversations")
        .update({ identity_reveal_status: "none" })
        .eq("id", revealRequest.conversation_id);

      // Notify requester
      await supabase.from("notifications").insert({
        user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", revealRequest.requester_id).single()).data?.user_id,
        type: "identity_reveal_declined",
        title: "Identity Reveal Declined",
        body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} declined the identity reveal request.`,
        reference_id: revealRequestId,
        reference_type: "identity_reveal",
      });

      revalidatePath("/messages");

      return { data: { success: true }, error: null };
    }
  } catch (error) {
    console.error("Failed to respond to identity reveal:", error);
    return { error: "Failed to respond to identity reveal" };
  }
}

export async function getIdentityRevealRequests() {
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

  const { data: sentRequests, error: sentError } = await supabase
    .from("identity_reveal_requests")
    .select(`
      *,
      recipient:participant_profiles!identity_reveal_requests_recipient_id_fkey(anonymous_display_name, anonymous_identifier),
      conversation:conversations(*)
    `)
    .eq("requester_id", profile.id)
    .order("requested_at", { ascending: false });

  if (sentError) throw sentError;

  const { data: receivedRequests, error: receivedError } = await supabase
    .from("identity_reveal_requests")
    .select(`
      *,
      requester:participant_profiles!identity_reveal_requests_requester_id_fkey(anonymous_display_name, anonymous_identifier),
      conversation:conversations(*)
    `)
    .eq("recipient_id", profile.id)
    .order("requested_at", { ascending: false });

  if (receivedError) throw receivedError;

  return { data: { sent: sentRequests || [], received: receivedRequests || [] }, error: null };
}