import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";

const profileSchema = z.object({
  anonymous_display_name: z.string().trim().min(2).max(50)
    .regex(/^[a-zA-Z0-9\\s'-]+$/),
  introduction: z.string().max(500).optional().default(""),
});

function toDto(profile: {
  id: string; userId: string; anonymousDisplayName: string | null;
  anonymousIdentifier: string | null; introduction: string | null;
  isEligible: boolean; isVerified: boolean; withdrawalRequestedAt: Date | null;
  suspendedAt: Date | null; suspensionReason: string | null; createdAt: Date; updatedAt: Date;
}) {
  return {
    id: profile.id, user_id: profile.userId,
    anonymous_display_name: profile.anonymousDisplayName ?? "",
    anonymous_identifier: profile.anonymousIdentifier ?? "",
    introduction: profile.introduction ?? "",
    is_eligible: profile.isEligible, is_verified: profile.isVerified,
    withdrawal_requested_at: profile.withdrawalRequestedAt?.toISOString() ?? null,
    suspended_at: profile.suspendedAt?.toISOString() ?? null,
    suspension_reason: profile.suspensionReason,
    created_at: profile.createdAt.toISOString(), updated_at: profile.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
    return NextResponse.json({ profile: profile ? toDto(profile) : null });
  } catch (error) {
    console.error("Profile fetch failed:", error);
    return NextResponse.json({ error: "Unable to load your profile." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = profileSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid display name and introduction." }, { status: 400 });
    }

    const existing = await prisma.profile.findUnique({ where: { userId: user.id } });
    const data = {
      anonymousDisplayName: parsed.data.anonymous_display_name,
      introduction: parsed.data.introduction || null,
    };
    const profile = existing
      ? await prisma.profile.update({ where: { userId: user.id }, data })
      : await prisma.profile.create({
          data: {
            userId: user.id, interests: [], ...data,
            anonymousIdentifier: `AH-${randomBytes(4).toString("hex").toUpperCase()}`,
          },
        });
    return NextResponse.json({ profile: toDto(profile) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That anonymous display name is already in use. Please choose another." }, { status: 409 });
    }
    console.error("Profile save failed:", error);
    return NextResponse.json({ error: "Unable to save your profile right now." }, { status: 500 });
  }
}
