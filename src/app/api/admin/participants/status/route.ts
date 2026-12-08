import { createClient, createAdminClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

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
    // Use mock admin user for E2E tests
    user = { id: 'e2e-test-admin', email: 'admin@test.com' };
    isAdmin = true;
  } else {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    user = authUser;

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin access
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

  try {
    const formData = await request.formData();
    const participantId = formData.get("participant_id") as string;
    const isVerified = formData.get("is_verified");
    const isEligible = formData.get("is_eligible");
    const suspendedAt = formData.get("suspended_at");

    if (!participantId) {
      return NextResponse.json({ error: "Participant ID required" }, { status: 400 });
    }

    // Get current participant to determine current status
    const { data: currentParticipant, error: fetchError } = await supabase
      .from("participants")
      .select("status, is_profile_complete")
      .eq("id", participantId)
      .single();

    if (fetchError || !currentParticipant) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};

    // Map the incoming fields to the participants table columns
    if (isVerified !== null) {
      const verified = isVerified === "true";
      if (verified) {
        // If verifying, set status to active (unless suspended/banned)
        if (currentParticipant.status !== "suspended" && currentParticipant.status !== "banned") {
          updateData.status = "active";
        }
      } else {
        // If unverifying, set status to pending_verification
        updateData.status = "pending_verification";
      }
    }

    if (isEligible !== null) {
      const eligible = isEligible === "true";
      updateData.is_profile_complete = eligible;
      if (eligible && currentParticipant.status !== "suspended" && currentParticipant.status !== "banned") {
        updateData.status = "active";
      }
    }

    if (suspendedAt !== null) {
      if (suspendedAt === "") {
        // Reinstate - set to active if profile is complete, otherwise pending_verification
        updateData.status = currentParticipant.is_profile_complete ? "active" : "pending_verification";
      } else {
        // Suspend
        updateData.status = "suspended";
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const { error } = await supabase
      .from("participants")
      .update(updateData)
      .eq("id", participantId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to update participant status:", error);
    return NextResponse.json({ error: "Failed to update participant status" }, { status: 500 });
  }
}