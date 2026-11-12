import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// PATCH /api/admin/pricing/rules/[id] → update or toggle seasonal rule
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  const { id } = await params;

  try {
    const body = await req.json();
    const updateData: Record<string, any> = {};

    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.propertyId !== undefined) updateData.propertyId = String(body.propertyId).trim();
    if (body.startDate !== undefined) updateData.startDate = String(body.startDate).trim();
    if (body.endDate !== undefined) updateData.endDate = String(body.endDate).trim();
    if (body.ruleType !== undefined) updateData.ruleType = body.ruleType === "FIXED" ? "FIXED" : "PERCENTAGE";
    if (body.percentageChange !== undefined) updateData.percentageChange = Number(body.percentageChange);
    if (body.villaNightOverride !== undefined) updateData.villaNightOverride = body.villaNightOverride ? Number(body.villaNightOverride) : null;
    if (body.roomRatesOverride !== undefined) updateData.roomRatesOverride = body.roomRatesOverride;
    if (body.minNights !== undefined) updateData.minNights = body.minNights ? Number(body.minNights) : null;
    if (body.weekendsOnly !== undefined) updateData.weekendsOnly = Boolean(body.weekendsOnly);
    if (body.color !== undefined) updateData.color = String(body.color).trim();
    if (body.notes !== undefined) updateData.notes = String(body.notes).trim();

    const updated = await db.seasonalRule.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ ok: true, rule: updated });
  } catch (err) {
    console.error("PATCH /api/admin/pricing/rules/[id] error:", err);
    return NextResponse.json({ error: "Failed to update seasonal rule." }, { status: 500 });
  }
}

// DELETE /api/admin/pricing/rules/[id] → delete seasonal rule
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  const { id } = await params;

  try {
    await db.seasonalRule.delete({
      where: { id },
    });
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("DELETE /api/admin/pricing/rules/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete seasonal rule." }, { status: 500 });
  }
}
