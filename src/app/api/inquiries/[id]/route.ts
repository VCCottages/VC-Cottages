import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// PATCH /api/inquiries/[id] → mark read / resolved — host only
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    const { status } = await req.json();
    if (!["NEW", "READ", "RESOLVED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const inquiry = await db.inquiry.update({ where: { id }, data: { status } });
    return NextResponse.json({ inquiry: { id: inquiry.id, status: inquiry.status } });
  } catch (e) {
    console.error("inquiry PATCH error", e);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}

// DELETE /api/inquiries/[id] → remove spam or archived inquiry — host only
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    await db.inquiry.delete({ where: { id } });
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    console.error("inquiry DELETE error", e);
    return NextResponse.json({ error: "Delete failed." }, { status: 500 });
  }
}
