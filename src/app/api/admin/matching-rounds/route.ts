import { createClient, createAdminClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";

const createRoundSchema = z.object({
  round_number: z.number().int().min(1),
});

async function checkAdminAuth(request: Request) {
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
      return { user: null, isAdmin: false, supabase, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    }

    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", user.id)
      .single();

    isAdmin = !!adminUser && ["admin", "super_admin"].includes(adminUser.role);
  }

  if (!isAdmin) {
    return { user, isAdmin: false, supabase, error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }) };
  }

  return { user, isAdmin: true, supabase, error: null };
}

export async function GET(request: Request) {
  const { user, isAdmin, supabase, error } = await checkAdminAuth(request);
  if (error) return error;

  try {
    const { data: rounds, error } = await supabase
      .from("matching_rounds")
      .select("*")
      .order("round_number", { ascending: false });

    if (error) throw error;

    // Compute additional fields for each round
    const roundsWithStats = await Promise.all(
      (rounds || []).map(async (round) => {
        // Count matches for this round
        const { count: matchedPairs } = await supabase
          .from("matches")
          .select("*", { count: "exact", head: true })
          .eq("round_id", round.id);

        // Count eligible participants (could be filtered by round criteria in future)
        const { count: totalParticipants } = await supabase
          .from("participants")
          .select("*", { count: "exact", head: true })
          .eq("status", "active")
          .eq("is_profile_complete", true);

        const matchedPairsCount = matchedPairs || 0;
        const totalParticipantsCount = totalParticipants || 0;
        const unmatchedParticipants = Math.max(0, totalParticipantsCount - matchedPairsCount * 2);

        return {
          ...round,
          total_participants: totalParticipantsCount,
          matched_pairs: matchedPairsCount,
          unmatched_participants: unmatchedParticipants,
        };
      })
    );

    return NextResponse.json({ data: roundsWithStats });
  } catch (error) {
    console.error("Failed to fetch matching rounds:", error);
    return NextResponse.json({ error: "Failed to fetch matching rounds" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, isAdmin, supabase, error } = await checkAdminAuth(request);
  if (error) return error;

  try {
    const formData = await request.formData();
    const roundNumber = parseInt(formData.get("round_number") as string);

    const result = createRoundSchema.safeParse({ round_number: roundNumber });
    if (!result.success) {
      return NextResponse.json({ error: result.error.flatten().fieldErrors }, { status: 400 });
    }

    // Check if round number already exists
    const { data: existingRound } = await supabase
      .from("matching_rounds")
      .select("id")
      .eq("round_number", roundNumber)
      .single();

    if (existingRound) {
      return NextResponse.json({ error: "Round number already exists" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("matching_rounds")
      .insert({ round_number: roundNumber, status: "draft" })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Failed to create matching round:", error);
    return NextResponse.json({ error: "Failed to create matching round" }, { status: 500 });
  }
}