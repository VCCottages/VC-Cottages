import { NextRequest, NextResponse } from "next/server";
import {
  passcodeMatches,
  checkLoginRateLimit,
  recordLoginFailure,
  clearLoginFailures,
  createSessionToken,
  isHost,
  HOST_COOKIE_NAME,
} from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// POST /api/admin/auth — host login gate.
// Persistently rate-limited (5 wrong attempts per 15 min per IP -> HTTP 429 + Retry-After).
// Issues a secure, HttpOnly 24-hour session cookie on success.
export async function POST(req: NextRequest) {
  try {
    const rateStatus = await checkLoginRateLimit(req);
    if (rateStatus.limited) {
      return NextResponse.json(
        { error: "Too many failed attempts — please try again in 15 minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(rateStatus.retryAfterSeconds || 900) },
        }
      );
    }

    const body = await req.json().catch(() => null);
    const passcode = body?.passcode;
    if (typeof passcode === "string" && passcodeMatches(passcode)) {
      await clearLoginFailures(req);
      const token = createSessionToken();
      const res = NextResponse.json({ ok: true });
      res.cookies.set(HOST_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 24 * 60 * 60, // 24 hours
      });
      return res;
    }

    const updated = await recordLoginFailure(req);
    // Small exponential backoff on repeated invalid attempts
    const delayMs = Math.min(2000, 150 * Math.pow(2, Math.max(0, updated.attemptsCount - 1)));
    await sleep(delayMs);

    if (updated.limited) {
      return NextResponse.json(
        { error: "Wrong passcode. Too many attempts — locked for 15 minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(updated.retryAfterSeconds || 900) },
        }
      );
    }

    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}

// GET /api/admin/auth — verifies whether the client holds a valid host session cookie
export async function GET(req: NextRequest) {
  if (isHost(req)) {
    return NextResponse.json({ authenticated: true });
  }
  return NextResponse.json({ authenticated: false }, { status: 401 });
}

// DELETE /api/admin/auth — host logout, clears the session cookie
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(HOST_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
