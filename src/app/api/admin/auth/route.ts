import { NextRequest, NextResponse } from "next/server";
import {
  passcodeMatches, loginThrottled, recordLoginFailure, clearLoginFailures,
} from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// POST /api/admin/auth — host login gate.
// Rate limited: 6 wrong attempts from one IP locks it out for 10 minutes.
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
      return NextResponse.json({ ok: true });
    }

    recordLoginFailure(req);
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
