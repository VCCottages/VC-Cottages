import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// PATCH /api/inquiries/[id] → mark read / resolved
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
