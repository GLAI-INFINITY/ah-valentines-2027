import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionTokens, setSessionCookies, verifySessionToken } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("refreshToken")?.value;
  if (!token) return NextResponse.json({ error: "No refresh token" }, { status: 401 });
  const payload = await verifySessionToken(token);
  if (!payload) return NextResponse.json({ error: "Invalid refresh token" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, email: true, isAdmin: true, isSuspended: true },
  });
  if (!user || user.isSuspended) return NextResponse.json({ error: "Account unavailable" }, { status: 401 });

  const tokens = await createSessionTokens(user);
  const response = NextResponse.json({ success: true });
  setSessionCookies(response, tokens);
  return response;
}
