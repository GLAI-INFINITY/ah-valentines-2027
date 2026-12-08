"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const sendChatRequestSchema = z.object({
  match_id: z.string().uuid(),
  message: z.string().max(500).optional(),
});

const respondToChatRequestSchema = z.object({
  chat_request_id: z.string().uuid(),
  action: z.enum(["accept", "decline"]),
});

export async function sendChatRequest(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Get participant profile
  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const matchId = formData.get("match_id") as string;
  const message = formData.get("message") as string | null;

  const result = sendChatRequestSchema.safeParse({ match_id: matchId, message: message || undefined });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    // Verify match exists and user is part of it
    const { data: match, error: matchError } = await supabase
      .from("matches")
      .select("id, participant_a_id, participant_b_id, status")
      .eq("id", matchId)
      .single();

    if (matchError || !match) {
      return { error: "Match not found" };
    }

    if (match.status !== "pending" && match.status !== "active") {
      return { error: "Match is not available for chat requests" };
    }

    // Check if user is part of this match
    const isParticipantA = match.participant_a_id === profile.id;
    const isParticipantB = match.participant_b_id === profile.id;

    if (!isParticipantA && !isParticipantB) {
      return { error: "You are not part of this match" };
    }

    const recipientId = isParticipantA ? match.participant_b_id : match.participant_a_id;

    // Check if chat request already exists
    const { data: existingRequest } = await supabase
      .from("chat_requests")
      .select("id, status")
      .eq("match_id", matchId)
      .eq("requester_id", profile.id)
      .single();

    if (existingRequest) {
      return { error: "Chat request already sent for this match" };
    }

    // Create chat request
    const { data, error } = await supabase
      .from("chat_requests")
      .insert({
        match_id: matchId,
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
      type: "chat_request_received",
      title: "New Chat Request",
      body: `You have a new chat request from ${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "a match"}`,
      reference_id: data.id,
      reference_type: "chat_request",
    });

    revalidatePath("/matching");
    revalidatePath("/messages");

    return { data, error: null };
  } catch (error) {
    console.error("Failed to send chat request:", error);
    return { error: "Failed to send chat request" };
  }
}

export async function respondToChatRequest(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Get participant profile
  const { data: profile } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" };
  }

  const chatRequestId = formData.get("chat_request_id") as string;
  const action = formData.get("action") as "accept" | "decline";

  const result = respondToChatRequestSchema.safeParse({ chat_request_id: chatRequestId, action });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    // Get chat request
    const { data: chatRequest, error: requestError } = await supabase
      .from("chat_requests")
      .select(`
        *,
        match:matches(*)
      `)
      .eq("id", chatRequestId)
      .single();

    if (requestError || !chatRequest) {
      return { error: "Chat request not found" };
    }

    // Verify user is the recipient
    if (chatRequest.recipient_id !== profile.id) {
      return { error: "Not authorized to respond to this request" };
    }

    if (chatRequest.status !== "pending") {
      return { error: "Chat request already responded to" };
    }

    if (action === "accept") {
      // Create conversation
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          match_id: chatRequest.match_id,
          chat_request_id: chatRequest.id,
          participant_a_id: chatRequest.requester_id,
          participant_b_id: chatRequest.recipient_id,
          status: "active",
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (convError) throw convError;

      // Update chat request status
      await supabase
        .from("chat_requests")
        .update({ status: "accepted", responded_at: new Date().toISOString() })
        .eq("id", chatRequestId);

      // Update match status
      await supabase
        .from("matches")
        .update({ status: "active" })
        .eq("id", chatRequest.match_id);

      // Notify requester
      await supabase.from("notifications").insert({
        user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", chatRequest.requester_id).single()).data?.user_id,
        type: "chat_request_accepted",
        title: "Chat Request Accepted",
        body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} accepted your chat request!`,
        reference_id: conversation.id,
        reference_type: "conversation",
      });

      revalidatePath("/matching");
      revalidatePath("/messages");

      return { data: { conversation_id: conversation.id }, error: null };
    } else {
      // Decline
      await supabase
        .from("chat_requests")
        .update({ status: "declined", responded_at: new Date().toISOString() })
        .eq("id", chatRequestId);

      // Notify requester
      await supabase.from("notifications").insert({
        user_id: (await supabase.from("participant_profiles").select("user_id").eq("id", chatRequest.requester_id).single()).data?.user_id,
        type: "chat_request_declined",
        title: "Chat Request Declined",
        body: `${(await supabase.from("participant_profiles").select("anonymous_display_name").eq("id", profile.id).single()).data?.anonymous_display_name || "Your match"} declined your chat request.`,
        reference_id: chatRequestId,
        reference_type: "chat_request",
      });

      revalidatePath("/matching");
      revalidatePath("/messages");

      return { data: { success: true }, error: null };
    }
  } catch (error) {
    console.error("Failed to respond to chat request:", error);
    return { error: "Failed to respond to chat request" };
  }
}

export async function getChatRequests() {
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

  // Get sent requests
  const { data: sentRequests, error: sentError } = await supabase
    .from("chat_requests")
    .select(`
      *,
      recipient:participant_profiles!chat_requests_recipient_id_fkey(anonymous_display_name, anonymous_identifier),
      match:matches(*)
    `)
    .eq("requester_id", profile.id)
    .order("requested_at", { ascending: false });

  if (sentError) throw sentError;

  // Get received requests
  const { data: receivedRequests, error: receivedError } = await supabase
    .from("chat_requests")
    .select(`
      *,
      requester:participant_profiles!chat_requests_requester_id_fkey(anonymous_display_name, anonymous_identifier),
      match:matches(*)
    `)
    .eq("recipient_id", profile.id)
    .order("requested_at", { ascending: false });

  if (receivedError) throw receivedError;

  return { data: { sent: sentRequests || [], received: receivedRequests || [] }, error: null };
}