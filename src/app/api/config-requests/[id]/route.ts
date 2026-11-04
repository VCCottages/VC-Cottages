import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// PATCH /api/config-requests/[id] → host marks NEW → IN_PROGRESS → DONE — host only
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    const { status } = await req.json();
    if (!["NEW", "IN_PROGRESS", "DONE"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const request = await db.configRequest.update({ where: { id }, data: { status } });
    return NextResponse.json({ request: { id: request.id, status: request.status } });
  } catch (e) {
    console.error("config-request PATCH error", e);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}

// DELETE /api/config-requests/[id] → discard a saved response — host only
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    await db.configRequest.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("config-request DELETE error", e);
    return NextResponse.json({ error: "Delete failed." }, { status: 500 });
  }
}
