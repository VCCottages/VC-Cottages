import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const dataToUpdate: any = {};
    if (body.postedToGoogle !== undefined) {
      dataToUpdate.postedToGoogle = Boolean(body.postedToGoogle);
    }
    if (body.helpful) {
      dataToUpdate.helpfulCount = { increment: 1 };
    }

    const updated = await db.review.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({ ok: true, review: updated });
  } catch (error: any) {
    console.error("Error updating review:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update review" },
      { status: 500 }
    );
  }
}
