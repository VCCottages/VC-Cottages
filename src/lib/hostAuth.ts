import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";

// ─── Host authentication for admin endpoints ───
// Every host/admin API call must carry a valid `vc_host_session` HttpOnly cookie
// or the `x-host-passcode` header. Comparisons are timing-safe (fixed-length SHA-256
// digests) and never leak the passcode.

const HOST_PASSCODE =
  process.env.HOST_PASSCODE ??
  (process.env.NODE_ENV === "production" ? "" : "royal2026");
const SESSION_SECRET =
  process.env.NEXTAUTH_SECRET || process.env.SESSION_SECRET || HOST_PASSCODE;
export const HOST_COOKIE_NAME = "vc_host_session";

function safeCompare(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Timing-safe comparison of a raw passcode against the host passcode. */
export function passcodeMatches(passcode: string): boolean {
  return Boolean(HOST_PASSCODE && passcode && safeCompare(passcode, HOST_PASSCODE));
}

/** Issues a signed, timestamped session token valid for 24 hours. */
export function createSessionToken(): string {
  const timestamp = Date.now().toString();
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(timestamp)
    .digest("hex");
  return `${timestamp}.${signature}`;
}

/** Validates a signed session token. Rejects expired (>24h) or forged tokens. */
export function verifySessionToken(token: string): boolean {
  if (!token || !token.includes(".") || !SESSION_SECRET) return false;
  const [timestampStr, signature] = token.split(".");
  const timestamp = Number(timestampStr);
  if (isNaN(timestamp)) return false;

  const now = Date.now();
  // Valid for 24 hours (86,400,000 ms)
  if (now - timestamp > 24 * 60 * 60 * 1000 || timestamp > now + 60 * 1000) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(timestampStr)
    .digest("hex");
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function isHost(req: NextRequest): boolean {
  // Check HttpOnly session cookie first
  const cookie = req.cookies.get(HOST_COOKIE_NAME)?.value;
  if (cookie && verifySessionToken(cookie)) return true;

  // Header fallback for API scripts / backward compatibility
  const header = req.headers.get("x-host-passcode");
  if (header && passcodeMatches(header)) return true;

  return false;
}

export function hostUnauthorized(): NextResponse {
  return NextResponse.json({ error: "Host authentication required." }, { status: 401 });
}

// ─── Persistent per-IP rate limiter (DB-backed with in-memory fallback) ───
// Protects POST /api/admin/auth against brute-force across Vercel serverless
// instances: 5 failed attempts in 15 minutes locks out the IP for 15 minutes.
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const memoryAttempts = new Map<
  string,
  { count: number; firstAt: number; lockedUntil: number }
>();

let bucketTableReady: Promise<void> | null = null;

async function ensureRateLimitTable(): Promise<void> {
  if (!bucketTableReady) {
    bucketTableReady = db
      .$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "RateLimitBucket" (
          "key" TEXT PRIMARY KEY,
          "count" INTEGER NOT NULL DEFAULT 0,
          "firstAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "lockedUntil" TIMESTAMP(3),
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`
      )
      .then(() => undefined)
      .catch((err) => {
        bucketTableReady = null;
        throw err;
      });
  }
  return bucketTableReady;
}

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function rateLimitKey(req: NextRequest): string {
  const hash = crypto
    .createHash("sha256")
    .update(`admin-auth:${clientIp(req)}`)
    .digest("hex")
    .slice(0, 32);
  return `admin-auth:${hash}`;
}

async function withBucketFallback<T>(
  dbAction: () => Promise<T>,
  memoryAction: () => T
): Promise<T> {
  try {
    return await dbAction();
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2021") {
      try {
        await ensureRateLimitTable();
        return await dbAction();
      } catch {
        return memoryAction();
      }
    }
    return memoryAction();
  }
}

export type RateLimitStatus = {
  limited: boolean;
  retryAfterSeconds: number;
  attemptsCount: number;
};

/** Checks whether the caller's IP is currently locked out from admin login attempts. */
export async function checkLoginRateLimit(req: NextRequest): Promise<RateLimitStatus> {
  const key = rateLimitKey(req);
  const nowMs = Date.now();
  const now = new Date(nowMs);

  return withBucketFallback(
    async () => {
      const rec = await db.rateLimitBucket.findUnique({ where: { key } });
      if (!rec) return { limited: false, retryAfterSeconds: 0, attemptsCount: 0 };

      if (rec.lockedUntil && rec.lockedUntil.getTime() > nowMs) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((rec.lockedUntil.getTime() - nowMs) / 1000)
        );
        return { limited: true, retryAfterSeconds, attemptsCount: rec.count };
      }

      if (nowMs - rec.firstAt.getTime() > LOCKOUT_MS) {
        await db.rateLimitBucket.delete({ where: { key } }).catch(() => {});
        return { limited: false, retryAfterSeconds: 0, attemptsCount: 0 };
      }

      return {
        limited: rec.count >= MAX_ATTEMPTS,
        retryAfterSeconds: rec.count >= MAX_ATTEMPTS ? Math.ceil(LOCKOUT_MS / 1000) : 0,
        attemptsCount: rec.count,
      };
    },
    () => {
      const rec = memoryAttempts.get(key);
      if (!rec) return { limited: false, retryAfterSeconds: 0, attemptsCount: 0 };
      if (rec.lockedUntil > nowMs) {
        return {
          limited: true,
          retryAfterSeconds: Math.max(1, Math.ceil((rec.lockedUntil - nowMs) / 1000)),
          attemptsCount: rec.count,
        };
      }
      if (now.getTime() - rec.firstAt > LOCKOUT_MS) {
        memoryAttempts.delete(key);
        return { limited: false, retryAfterSeconds: 0, attemptsCount: 0 };
      }
      return { limited: false, retryAfterSeconds: 0, attemptsCount: rec.count };
    }
  );
}

/** Records a failed login attempt and returns the updated lockout state. */
export async function recordLoginFailure(req: NextRequest): Promise<RateLimitStatus> {
  const key = rateLimitKey(req);
  const nowMs = Date.now();
  const now = new Date(nowMs);
  const lockDate = new Date(nowMs + LOCKOUT_MS);

  return withBucketFallback(
    async () => {
      const existing = await db.rateLimitBucket.findUnique({ where: { key } });
      if (!existing || nowMs - existing.firstAt.getTime() > LOCKOUT_MS) {
        await db.rateLimitBucket.upsert({
          where: { key },
          create: { key, count: 1, firstAt: now, lockedUntil: null },
          update: { count: 1, firstAt: now, lockedUntil: null },
        });
        return { limited: false, retryAfterSeconds: 0, attemptsCount: 1 };
      }

      const nextCount = existing.count + 1;
      const locked = nextCount >= MAX_ATTEMPTS;
      await db.rateLimitBucket.update({
        where: { key },
        data: {
          count: nextCount,
          lockedUntil: locked ? lockDate : existing.lockedUntil,
        },
      });
      return {
        limited: locked,
        retryAfterSeconds: locked ? Math.ceil(LOCKOUT_MS / 1000) : 0,
        attemptsCount: nextCount,
      };
    },
    () => {
      const rec = memoryAttempts.get(key);
      if (!rec || nowMs - rec.firstAt > LOCKOUT_MS) {
        memoryAttempts.set(key, { count: 1, firstAt: nowMs, lockedUntil: 0 });
        return { limited: false, retryAfterSeconds: 0, attemptsCount: 1 };
      }
      rec.count += 1;
      const locked = rec.count >= MAX_ATTEMPTS;
      if (locked) rec.lockedUntil = nowMs + LOCKOUT_MS;
      return {
        limited: locked,
        retryAfterSeconds: locked ? Math.ceil(LOCKOUT_MS / 1000) : 0,
        attemptsCount: rec.count,
      };
    }
  );
}

/** Clears recorded failures for this IP after a successful authentication. */
export async function clearLoginFailures(req: NextRequest): Promise<void> {
  const key = rateLimitKey(req);
  await withBucketFallback(
    async () => {
      await db.rateLimitBucket.delete({ where: { key } }).catch(() => {});
    },
    () => {
      memoryAttempts.delete(key);
    }
  );
}
