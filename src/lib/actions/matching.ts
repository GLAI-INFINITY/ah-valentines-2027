"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createMatchingRoundSchema = z.object({
  round_number: z.number().int().min(1),
});

const runMatchingSchema = z.object({
  round_id: z.string().uuid(),
});

export async function createMatchingRound(roundNumber: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Check if user is admin
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  const result = createMatchingRoundSchema.safeParse({ round_number: roundNumber });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    const { data, error } = await supabase
      .from("matching_rounds")
      .insert({ round_number: roundNumber, status: "pending" })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/matches");
    return { data, error: null };
  } catch (error) {
    console.error("Failed to create matching round:", error);
    return { error: "Failed to create matching round" };
  }
}

export async function runMatchingEngine(roundId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Check if user is admin
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  const result = runMatchingSchema.safeParse({ round_id: roundId });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  try {
    // Update round status to in_progress
    await supabase
      .from("matching_rounds")
      .update({ status: "in_progress", started_at: new Date().toISOString() })
      .eq("id", roundId);

    // Get all eligible participants without a match in this round
    const { data: participants, error: participantsError } = await supabase
      .from("participant_profiles")
      .select("id")
      .eq("is_eligible", true)
      .eq("is_verified", true)
      .is("suspended_at", null);

    if (participantsError) throw participantsError;

    // Get existing matches in this round
    const { data: existingMatches } = await supabase
      .from("matches")
      .select("participant_a_id, participant_b_id")
      .eq("round_id", roundId);

    const matchedParticipantIds = new Set<string>();
    existingMatches?.forEach((m) => {
      matchedParticipantIds.add(m.participant_a_id);
      matchedParticipantIds.add(m.participant_b_id);
    });

    // Filter available participants
    const availableParticipants = (participants || [])
      .filter((p) => !matchedParticipantIds.has(p.id))
      .map((p) => p.id);

    // Shuffle and pair
    const shuffled = [...availableParticipants].sort(() => Math.random() - 0.5);
    const pairs: { participant_a_id: string; participant_b_id: string }[] = [];

    for (let i = 0; i < shuffled.length - 1; i += 2) {
      pairs.push({
        participant_a_id: shuffled[i],
        participant_b_id: shuffled[i + 1],
      });
    }

    // Insert matches
    if (pairs.length > 0) {
      const { error: matchesError } = await supabase
        .from("matches")
        .insert(
          pairs.map((pair) => ({
            round_id: roundId,
            ...pair,
            status: "pending",
          }))
        );

      if (matchesError) throw matchesError;
    }

    // Update round with results
    await supabase
      .from("matching_rounds")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        total_participants: availableParticipants.length,
        matched_pairs: pairs.length,
        unmatched_participants: availableParticipants.length % 2,
      })
      .eq("id", roundId);

    revalidatePath("/admin/matches");
    revalidatePath("/matching");

    return {
      data: {
        total_participants: availableParticipants.length,
        matched_pairs: pairs.length,
        unmatched_participants: availableParticipants.length % 2,
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to run matching engine:", error);

    // Mark round as cancelled on error
    await supabase
      .from("matching_rounds")
      .update({ status: "cancelled" })
      .eq("id", roundId);

    return { error: "Failed to run matching engine" };
  }
}

export async function getMatchingRounds() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("matching_rounds")
    .select("*")
    .order("round_number", { ascending: false });

  if (error) throw error;
  return { data, error: null };
}

export async function getRoundMatches(roundId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("matches")
    .select(`
      *,
      participant_a:participant_profiles!matches_participant_a_id_fkey(*),
      participant_b:participant_profiles!matches_participant_b_id_fkey(*)
    `)
    .eq("round_id", roundId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return { data, error: null };
}

const respondToMatchSchema = z.object({
  match_id: z.string().uuid(),
  accept: z.boolean(),
});

/**
 * A match remains pending until both participants accept it.
 * Authorization and the row lock are enforced by the database RPC.
 */
export async function respondToMatch(matchId: string, accept: boolean) {
  const result = respondToMatchSchema.safeParse({ match_id: matchId, accept });
  if (!result.success) {
    return { error: result.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  try {
    const { data, error } = await supabase.rpc("respond_to_match", {
      p_match_id: matchId,
      p_accept: accept,
    });

    if (error) throw error;

    revalidatePath("/matching");
    revalidatePath("/messages");
    revalidatePath("/admin/matches");

    return { data: Array.isArray(data) ? data[0] : data, error: null };
  } catch (error) {
    console.error("Failed to respond to match:", error);
    return { error: "Unable to update your match response. Please try again." };
  }
}


const matchingPreferencesSchema = z.object({
  age: z.number().int().min(18).max(100),
  gender: z.enum(["MALE", "FEMALE"]),
  preferred_gender: z.enum(["MEN", "WOMEN", "EVERYONE"]),
  min_age: z.number().int().min(18).max(100),
  max_age: z.number().int().min(18).max(100),
}).refine((value) => value.min_age <= value.max_age, {
  message: "Minimum age cannot exceed maximum age",
  path: ["min_age"],
});

export async function saveMatchingPreferences(input: {
  age: number;
  gender: "MALE" | "FEMALE";
  preferred_gender: "MEN" | "WOMEN" | "EVERYONE";
  min_age: number;
  max_age: number;
}) {
  const parsed = matchingPreferencesSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile, error: profileError } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) return { error: "Participant profile not found" };

  const { data, error } = await supabase
    .from("matching_preferences")
    .upsert({
      participant_id: profile.id,
      ...parsed.data,
      updated_at: new Date().toISOString(),
    }, { onConflict: "participant_id" })
    .select()
    .single();

  if (error) {
    console.error("Failed to save matching preferences:", error);
    return { error: "Unable to save matching preferences" };
  }

  revalidatePath("/profile");
  revalidatePath("/matching");
  return { data, error: null };
}

export async function requestAutomaticMatch() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data, error } = await supabase.rpc("request_automatic_match");
  if (error) {
    return { error: error.message || "Unable to request a match" };
  }

  revalidatePath("/matching");
  revalidatePath("/messages");
  return { data: Array.isArray(data) ? data[0] : data, error: null };
}
