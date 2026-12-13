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
  const result = runMatchingSchema.safeParse({ round_id: roundId });
  if (!result.success) return { error: result.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return { error: "Forbidden: Admin access required" };
  }

  // Manual runs process the same participant queue and call the same database
  // matching function as participant requests; no second random pairing path.
  const { data, error } = await supabase.rpc("run_queued_matching");
  if (error) {
    console.error("Failed to process matching queue:", error);
    return { error: "Failed to process the matching queue" };
  }

  revalidatePath("/admin/matches");
  revalidatePath("/matching");

  const summary = Array.isArray(data) ? data[0] : data;
  return { data: summary, error: null };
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


export async function saveMatchingInterests(interests: string[]) {
  const cleaned = [...new Set(interests.map((value) => value.trim()).filter(Boolean))]
    .slice(0, 20);

  if (cleaned.some((value) => value.length > 40)) {
    return { error: "Each interest must be 40 characters or fewer" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile, error: profileError } = await supabase
    .from("participant_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) return { error: "Participant profile not found" };

  const { error } = await supabase
    .from("participant_profiles")
    .update({ interests: cleaned })
    .eq("id", profile.id);

  if (error) {
    console.error("Failed to save matching interests:", error);
    return { error: "Unable to save interests" };
  }

  revalidatePath("/profile");
  revalidatePath("/matching");
  return { data: { interests: cleaned }, error: null };
}
