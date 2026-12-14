import { NextRequest, NextResponse } from "next/server";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionTokens, setSessionCookies } from "@/lib/auth/session";

export const runtime = "nodejs";

const bodySchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/).transform(v => v.trim()),
  email: z.string().email().max(254).transform(v => v.trim().toLowerCase()),
  password: z.string().min(12).max(128)
    .regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/),
  agreeToRules: z.literal(true),
  confirmEligibility: z.literal(true),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Please complete all required fields and meet the password requirements." }, { status: 400 });
    const { username, email, password } = parsed.data;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
      select: { username: true, email: true },
    });
    if (existing) {
      return NextResponse.json({
        error: existing.username === username ? "This username is already taken." : "An account with this email already exists.",
      }, { status: 409 });
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id, memoryCost: 2 ** 16, timeCost: 3, parallelism: 1,
    });

    const user = await prisma.user.create({
      data: {
        username, email, passwordHash,
        profile: { create: { interests: [], isEligible: true } },
      },
      select: { id: true, username: true, email: true, displayName: true, isAdmin: true },
    });

    const tokens = await createSessionTokens(user);
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookies(response, tokens);
    return response;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That username or email is already registered." }, { status: 409 });
    }
    console.error("Registration failed:", error);
    return NextResponse.json({ error: "Unable to create your account right now." }, { status: 500 });
  }
}
