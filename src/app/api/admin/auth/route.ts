import { NextRequest, NextResponse } from "next/server";
import {
  passcodeMatches, loginThrottled, recordLoginFailure, clearLoginFailures,
  createSessionToken, isHost, HOST_COOKIE_NAME,
} from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// POST /api/admin/auth — host login gate.
// Rate limited: 5 wrong attempts from one IP locks it out for 10 minutes.
// Issues a secure, HttpOnly 24-hour session cookie on success.
export async function POST(req: NextRequest) {
  try {
    if (loginThrottled(req)) {
      return NextResponse.json(
        { error: "Too many attempts — please try again in about 10 minutes." },
        { status: 429 }
      );
    }

    const { passcode } = await req.json();
    if (typeof passcode === "string" && passcodeMatches(passcode)) {
      clearLoginFailures(req);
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

    recordLoginFailure(req);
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
