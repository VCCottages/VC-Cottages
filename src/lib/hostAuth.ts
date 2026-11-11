import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// ─── Host authentication for admin endpoints ───
// Every host/admin API call must carry the host passcode in the
// `x-host-passcode` header. The comparison is timing-safe (both sides are
// hashed to a fixed length before comparing) and never leaks the passcode.

const HOST_PASSCODE = process.env.HOST_PASSCODE ?? "royal2026";
const SESSION_SECRET = process.env.NEXTAUTH_SECRET || process.env.SESSION_SECRET || HOST_PASSCODE;
export const HOST_COOKIE_NAME = "vc_host_session";

function safeCompare(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Timing-safe comparison of a raw passcode against the host passcode. */
export function passcodeMatches(passcode: string): boolean {
  return !!passcode && safeCompare(passcode, HOST_PASSCODE);
}

/** Issues a signed, timestamped session token valid for 24 hours. */
export function createSessionToken(): string {
  const timestamp = Date.now().toString();
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(timestamp).digest("hex");
  return `${timestamp}.${signature}`;
}

/** Validates a signed session token. Rejects expired (>24h) or forged tokens. */
export function verifySessionToken(token: string): boolean {
  if (!token || !token.includes(".")) return false;
  const [timestampStr, signature] = token.split(".");
  const timestamp = Number(timestampStr);
  if (isNaN(timestamp)) return false;

  const now = Date.now();
  // Valid for 24 hours (86,400,000 ms)
  if (now - timestamp > 24 * 60 * 60 * 1000 || timestamp > now + 60 * 1000) {
    return false;
  }

  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(timestampStr).digest("hex");
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function isHost(req: NextRequest): boolean {
  // Check header first (backward compatibility)
  const header = req.headers.get("x-host-passcode");
  if (header && passcodeMatches(header)) return true;

  // Check HttpOnly session cookie
  const cookie = req.cookies.get(HOST_COOKIE_NAME)?.value;
  if (cookie && verifySessionToken(cookie)) return true;

  return false;
}

export function hostUnauthorized(): NextResponse {
  return NextResponse.json({ error: "Host authentication required." }, { status: 401 });
}

// ─── Simple in-memory rate limiter (per IP, sliding lockout) ───
// Protects the login gate against brute force. 5 failed attempts lock the
// IP out for 10 minutes.
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 10 * 60 * 1000;
const attempts = new Map<string, { count: number; firstAt: number; lockedUntil: number }>();

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Returns true if this IP is currently locked out (and records an attempt otherwise). */
export function loginThrottled(req: NextRequest): boolean {
  const key = clientIp(req);
  const now = Date.now();
  const rec = attempts.get(key);

  if (rec) {
    if (rec.lockedUntil > now) return true;
    // window older than the lockout duration → start a fresh window
    if (now - rec.firstAt > LOCKOUT_MS) attempts.delete(key);
  }
  return false;
}

export function recordLoginFailure(req: NextRequest): void {
  const key = clientIp(req);
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now - rec.firstAt > LOCKOUT_MS) {
    attempts.set(key, { count: 1, firstAt: now, lockedUntil: 0 });
    return;
  }
  rec.count += 1;
  if (rec.count >= MAX_ATTEMPTS) rec.lockedUntil = now + LOCKOUT_MS;
}

export function clearLoginFailures(req: NextRequest): void {
  attempts.delete(clientIp(req));
}
// state note: lockout map lives in module memory, resets on redeploy
