import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const HOST_PASSCODE = process.env.HOST_PASSCODE ?? "royal2026";

// POST /api/admin/auth — host login gate
export async function POST(req: NextRequest) {
  try {
    const { passcode } = await req.json();
    if (passcode === HOST_PASSCODE) {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
