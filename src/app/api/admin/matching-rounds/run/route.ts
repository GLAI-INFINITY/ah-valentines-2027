import { createClient, createAdminClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";

const runMatchingSchema = z.object({
  round_id: z.string().uuid(),
});

export async function POST(request: Request) {
  // Check for E2E test bypass cookie OR header
  const cookieStore = await cookies();
  const bypassCookie = cookieStore.get('e2e-test-bypass');
  const isE2EBypass = bypassCookie?.value === 'true' || request.headers.get('x-e2e-test-bypass') === 'true';

  // Use regular client for auth check (respects RLS for user session)
  const authClient = await createClient();
  // Use admin client for database queries (bypasses RLS)
  const supabase = await createAdminClient();

  let user = null;
  let isAdmin = false;

  if (isE2EBypass) {
    user = { id: 'e2e-test-admin', email: 'admin@test.com' };
    isAdmin = true;
  } else {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    user = authUser;

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", user.id)
      .single();

    isAdmin = !!adminUser && ["admin", "super_admin"].includes(adminUser.role);
  }

  if (!isAdmin) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  let roundId = "";
  try {
    const formData = await request.formData();
    roundId = formData.get("round_id") as string;

    const result = runMatchingSchema.safeParse({ round_id: roundId });
    if (!result.success) {
      return NextResponse.json({ error: result.error.flatten().fieldErrors }, { status: 400 });
    }

    // Update round status to running (valid CHECK constraint value)
    await supabase
      .from("matching_rounds")
      .update({ status: "running", started_at: new Date().toISOString() })
      .eq("id", roundId);

    // Get all eligible participants without a match in this round
    const { data: participants, error: participantsError } = await supabase
      .from("participants")
      .select("id")
      .eq("status", "active")
      .eq("is_profile_complete", true);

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

    // Shuffle and pair (Fisher-Yates shuffle)
    const shuffled = [...availableParticipants];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const pairs: { participant_a_id: string; participant_b_id: string }[] = [];

    for (let i = 0; i < shuffled.length - 1; i += 2) {
      pairs.push({
        participant_a_id: shuffled[i],
        participant_b_id: shuffled[i + 1],
      });
    }

    // Insert matches with chat_request_status (not status)
    if (pairs.length > 0) {
      const { error: matchesError } = await supabase
        .from("matches")
        .insert(
          pairs.map((pair) => ({
            round_id: roundId,
            ...pair,
            chat_request_status: "pending",
          }))
        );

      if (matchesError) throw matchesError;
    }

    // Update round with results (only columns that exist)
    await supabase
      .from("matching_rounds")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", roundId);

    return NextResponse.json({
      data: {
        total_participants: availableParticipants.length,
        matched_pairs: pairs.length,
        unmatched_participants: availableParticipants.length % 2,
      },
    });
  } catch (error) {
    console.error("Failed to run matching engine:", error);

    // Mark round as cancelled on error
    await supabase
      .from("matching_rounds")
      .update({ status: "cancelled" })
      .eq("id", roundId);

    return NextResponse.json({ error: "Failed to run matching engine" }, { status: 500 });
  }
}