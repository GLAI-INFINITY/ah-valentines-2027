import { NextRequest, NextResponse } from "next/server";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionTokens, setSessionCookies } from "@/lib/auth/session";

export const runtime = "nodejs";

const bodySchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter your email or username and password." }, { status: 400 });

    const identifier = parsed.data.email;
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier.toLowerCase() }, { username: identifier }] },
    });
    if (!user) return NextResponse.json({ error: "Invalid email/username or password." }, { status: 401 });
    if (user.isSuspended) return NextResponse.json({ error: "Your account is suspended.", reason: user.suspendedReason }, { status: 403 });

    let valid = false;
    try { valid = await argon2.verify(user.passwordHash, parsed.data.password); } catch { valid = false; }
    if (!valid) return NextResponse.json({ error: "Invalid email/username or password." }, { status: 401 });

    const tokens = await createSessionTokens({ id: user.id, username: user.username, email: user.email, isAdmin: user.isAdmin });
    const response = NextResponse.json({
      user: { id: user.id, username: user.username, email: user.email, displayName: user.displayName, isAdmin: user.isAdmin },
    });
    setSessionCookies(response, tokens);
    return response;
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
