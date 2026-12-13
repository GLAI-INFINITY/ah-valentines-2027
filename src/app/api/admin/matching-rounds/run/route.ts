import { createClient, createAdminClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const isE2EBypass =
    process.env.NODE_ENV !== "production" &&
    (cookieStore.get("e2e-test-bypass")?.value === "true" ||
      request.headers.get("x-e2e-test-bypass") === "true");

  // E2E bypass is deliberately non-functional outside non-production test runs.
  if (isE2EBypass) {
    return NextResponse.json({
      data: {
        processed_requests: 0,
        matched_pairs: 0,
        unmatched_requests: 0,
        test_mode: true,
      },
    });
  }

  const authClient = await createClient();
  const adminClient = await createAdminClient();

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: adminUser, error: adminError } = await adminClient
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (adminError || !adminUser || !["admin", "super_admin"].includes(adminUser.role)) {
    return NextResponse.json(
      { error: "Forbidden: Admin access required" },
      { status: 403 },
    );
  }

  // Use the participant request queue and the same reciprocal matching engine
  // used by participant-initiated requests. The caller's session is required
  // because the database RPC independently verifies the admin role.
  const { data, error } = await authClient.rpc("run_queued_matching");

  if (error) {
    console.error("Failed to run queued matching:", error);
    return NextResponse.json(
      { error: "Failed to process the matching queue" },
      { status: 500 },
    );
  }

  const result = Array.isArray(data) ? data[0] : data;
  const processedRequests = Number(result?.processed_requests ?? 0);
  const createdMatches = Number(result?.created_matches ?? 0);

  return NextResponse.json({
    data: {
      processed_requests: processedRequests,
      matched_pairs: createdMatches,
      unmatched_requests: Math.max(0, processedRequests - createdMatches * 2),
    },
  });
}
