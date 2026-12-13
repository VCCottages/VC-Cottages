import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendCancellationEmail, sendPaymentVerifiedEmail } from "@/lib/email";
import {
  eachNight,
  getProperty,
  nightsBetween,
  parseBookingRoomAllocations,
  type PropertyId,
} from "@/lib/cottage";

export const dynamic = "force-dynamic";

function resolveBookingPropertyId(b: {
  propertyId?: string | null;
  roomType?: string | null;
  confirmationCode?: string | null;
}): PropertyId {
  if (b.propertyId === "vc-royal-blossom" || b.propertyId === "ooty-royal-misty") {
    return b.propertyId;
  }
  const isBlossom =
    b.roomType?.includes("Royal Blossom") || b.confirmationCode?.includes("-RB-");
  return isBlossom ? "vc-royal-blossom" : "ooty-royal-misty";
}

async function findDateConflict(params: {
  excludeBookingId: string;
  propertyId: PropertyId;
  checkIn: string;
  checkOut: string;
  mode: string;
  roomType?: string | null;
}): Promise<string | null> {
  const { excludeBookingId, propertyId, checkIn, checkOut, mode, roomType } = params;
  const prop = getProperty(propertyId);
  const roomsTotal = prop.bedrooms;

  const [blocked, otherBookings] = await Promise.all([
    db.blockedDate.findMany({
      where: {
        propertyId: { in: ["all", propertyId] },
        date: { gte: checkIn, lt: checkOut },
      },
      select: { date: true },
    }),
    db.booking.findMany({
      where: {
        id: { not: excludeBookingId },
        status: "CONFIRMED",
        checkOut: { gt: checkIn },
        checkIn: { lt: checkOut },
      },
      select: {
        propertyId: true,
        confirmationCode: true,
        mode: true,
        roomType: true,
        checkIn: true,
        checkOut: true,
      },
    }),
  ]);

  if (blocked.length > 0) {
    return `Date ${blocked[0].date} is currently blocked on the calendar for ${prop.shortName}.`;
  }

  const propBookings = otherBookings.filter(
    (b) => resolveBookingPropertyId(b) === propertyId
  );

  const roomSold = new Map<string, number>();
  const roomTypeSold = new Map<string, number>();
  const villaNights = new Set<string>();

  for (const b of propBookings) {
    if (b.mode?.toUpperCase() === "ROOM") {
      const alloc = parseBookingRoomAllocations(b.roomType, propertyId);
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        roomSold.set(n, (roomSold.get(n) ?? 0) + alloc.totalRooms);
        for (const [rtId, qty] of Object.entries(alloc.countsByRoomTypeId)) {
          const key = `${n}::${rtId}`;
          roomTypeSold.set(key, (roomTypeSold.get(key) ?? 0) + qty);
        }
      }
    } else {
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        villaNights.add(n);
      }
    }
  }

  const isVilla = mode === "VILLA" || mode === "villa";
  const targetAlloc = isVilla ? null : parseBookingRoomAllocations(roomType, propertyId);

  for (const n of eachNight(checkIn, checkOut)) {
    if (isVilla) {
      if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= 1) {
        return `Night ${n} already has another booking at ${prop.shortName}.`;
      }
    } else {
      const soldTotal = roomSold.get(n) ?? 0;
      const requestedTotal = targetAlloc?.totalRooms ?? 1;
      if (villaNights.has(n) || soldTotal + requestedTotal > roomsTotal) {
        return `Night ${n} does not have enough bedrooms open (${Math.max(0, roomsTotal - soldTotal)} remaining) at ${prop.shortName}.`;
      }
      if (targetAlloc) {
        for (const [rtId, qty] of Object.entries(targetAlloc.countsByRoomTypeId)) {
          const rt = prop.roomTypes.find((r) => r.id === rtId);
          if (!rt) continue;
          const cur = roomTypeSold.get(`${n}::${rtId}`) ?? 0;
          if (cur + qty > rt.count) {
            return `Night ${n} does not have ${qty} ${rt.label} room(s) available (${Math.max(0, rt.count - cur)} left).`;
          }
        }
      }
    }
  }

  return null;
}

// PATCH /api/bookings/[id] → host updates booking status, payment, check-in/out, dates, or notes
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await db.booking.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    let shouldSendPaymentVerifiedEmail = false;
    let shouldSendCancellationEmail = false;

    // 1. Check-in / Check-out desk operations
    if (body.markCheckedIn !== undefined) {
      updateData.checkedInAt = body.markCheckedIn ? new Date() : null;
    }
    if (body.markCheckedOut !== undefined) {
      updateData.checkedOutAt = body.markCheckedOut ? new Date() : null;
    }

    // 2. Payment status & financial adjustments
    if (body.paymentStatus !== undefined) {
      if (!["PENDING", "VERIFIED"].includes(body.paymentStatus)) {
        return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
      }
      updateData.paymentStatus = body.paymentStatus;
      if (
        body.paymentStatus === "VERIFIED" &&
        existing.paymentStatus !== "VERIFIED" &&
        body.skipEmail !== true
      ) {
        shouldSendPaymentVerifiedEmail = true;
      }
    }

    if (body.totalAmount !== undefined || body.amountPaid !== undefined || body.amountDue !== undefined) {
      const nextTotal =
        body.totalAmount !== undefined
          ? Math.max(0, Math.round(Number(body.totalAmount)))
          : existing.totalAmount;
      const nextPaid =
        body.amountPaid !== undefined
          ? Math.max(0, Math.round(Number(body.amountPaid)))
          : existing.amountPaid;
      const nextDue =
        body.amountDue !== undefined
          ? Math.max(0, Math.round(Number(body.amountDue)))
          : Math.max(0, nextTotal - nextPaid);
      updateData.totalAmount = nextTotal;
      updateData.amountPaid = nextPaid;
      updateData.amountDue = nextDue;
    }

    if (body.paymentPlan !== undefined && ["FULL", "ADVANCE"].includes(body.paymentPlan)) {
      updateData.paymentPlan = body.paymentPlan;
    }
    if (body.upiRef !== undefined) {
      updateData.upiRef = body.upiRef ? String(body.upiRef).trim().toUpperCase().slice(0, 40) : null;
    }
    if (body.channelCommission !== undefined) {
      updateData.channelCommission = Math.max(0, Math.round(Number(body.channelCommission)));
    }

    // 3. Guest & booking metadata
    if (body.guestName !== undefined) {
      const cleanName = String(body.guestName).trim();
      if (cleanName.length < 2) {
        return NextResponse.json({ error: "Guest name must be at least 2 characters." }, { status: 400 });
      }
      updateData.guestName = cleanName;
    }
    if (body.guestPhone !== undefined) {
      updateData.guestPhone = String(body.guestPhone).trim();
    }
    if (body.guestEmail !== undefined) {
      updateData.guestEmail = String(body.guestEmail).trim();
    }
    if (body.guests !== undefined) {
      updateData.guests = Math.max(1, Math.round(Number(body.guests)));
    }
    if (body.source !== undefined) {
      updateData.source = String(body.source).toUpperCase().trim();
    }
    if (body.externalBookingId !== undefined) {
      updateData.externalBookingId = body.externalBookingId
        ? String(body.externalBookingId).trim().slice(0, 80)
        : null;
    }
    if (body.specialRequests !== undefined) {
      updateData.specialRequests = body.specialRequests
        ? String(body.specialRequests).trim().slice(0, 1000)
        : null;
    }
    if (body.internalNotes !== undefined) {
      updateData.internalNotes = body.internalNotes
        ? String(body.internalNotes).trim().slice(0, 1000)
        : null;
    }

    // 4. Dates / Property / Mode / Room edits
    const nextPropertyId: PropertyId =
      body.propertyId === "vc-royal-blossom" || body.propertyId === "ooty-royal-misty"
        ? body.propertyId
        : resolveBookingPropertyId(existing);
    const nextCheckIn = typeof body.checkIn === "string" ? body.checkIn : existing.checkIn;
    const nextCheckOut = typeof body.checkOut === "string" ? body.checkOut : existing.checkOut;
    const nextMode =
      body.mode === "ROOM" || body.mode === "VILLA"
        ? body.mode
        : existing.mode;
    const datesOrUnitChanged =
      body.checkIn !== undefined ||
      body.checkOut !== undefined ||
      body.propertyId !== undefined ||
      body.mode !== undefined ||
      body.roomType !== undefined;

    if (datesOrUnitChanged) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nextCheckIn) || !/^\d{4}-\d{2}-\d{2}$/.test(nextCheckOut) || nextCheckIn >= nextCheckOut) {
        return NextResponse.json({ error: "Invalid check-in or check-out dates." }, { status: 400 });
      }
      updateData.propertyId = nextPropertyId;
      updateData.checkIn = nextCheckIn;
      updateData.checkOut = nextCheckOut;
      updateData.nights = nightsBetween(nextCheckIn, nextCheckOut);
      updateData.mode = nextMode;
      if (body.roomType !== undefined) {
        updateData.roomType = body.roomType ? String(body.roomType).trim() : null;
      }
    }

    // 5. Status transitions (CONFIRMED <-> CANCELLED)
    if (body.status !== undefined) {
      if (!["CONFIRMED", "CANCELLED"].includes(body.status)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      updateData.status = body.status;
      if (body.status === "CANCELLED") {
        updateData.cancellationReason =
          typeof body.cancellationReason === "string" && body.cancellationReason.trim()
            ? body.cancellationReason.trim()
            : "Cancelled by host";
        updateData.cancelledAt = new Date();
        if (existing.status !== "CANCELLED" && body.skipEmail !== true) {
          shouldSendCancellationEmail = true;
        }
      } else {
        updateData.cancellationReason = null;
        updateData.cancelledAt = null;
      }
    }

    const nextRoomType =
      body.roomType !== undefined
        ? body.roomType
          ? String(body.roomType).trim()
          : null
        : existing.roomType;
    const resultingStatus = (updateData.status as string | undefined) ?? existing.status;
    const needsConflictCheck =
      resultingStatus === "CONFIRMED" &&
      ((existing.status === "CANCELLED" && body.status === "CONFIRMED") || datesOrUnitChanged);

    if (needsConflictCheck) {
      const conflictErr = await findDateConflict({
        excludeBookingId: existing.id,
        propertyId: nextPropertyId,
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        mode: nextMode,
        roomType: nextRoomType,
      });
      if (conflictErr) {
        return NextResponse.json({ error: `Conflict: ${conflictErr}` }, { status: 409 });
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ booking: existing });
    }

    const updated = await db.booking.update({
      where: { id },
      data: updateData,
    });

    if (
      shouldSendPaymentVerifiedEmail &&
      updated.guestEmail &&
      !updated.guestEmail.endsWith("@direct.vccottages.com") &&
      updated.guestEmail !== "ota-sync@vccottages.com"
    ) {
      sendPaymentVerifiedEmail({
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        confirmationCode: updated.confirmationCode,
        mode: updated.mode,
        roomType: updated.roomType,
        checkIn: updated.checkIn,
        checkOut: updated.checkOut,
        amountPaid: updated.amountPaid,
        amountDue: updated.amountDue,
      }).catch((err) => console.error("Payment verified email error:", err));
    }

    if (
      shouldSendCancellationEmail &&
      updated.guestEmail &&
      !updated.guestEmail.endsWith("@direct.vccottages.com") &&
      updated.guestEmail !== "ota-sync@vccottages.com"
    ) {
      sendCancellationEmail({
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        confirmationCode: updated.confirmationCode,
        mode: updated.mode,
        roomType: updated.roomType,
        checkIn: updated.checkIn,
        checkOut: updated.checkOut,
        cancellationReason: updated.cancellationReason,
        totalAmount: updated.totalAmount,
        amountPaid: updated.amountPaid,
      }).catch((err) => console.error("Cancellation email error:", err));
    }

    return NextResponse.json({ booking: updated });
  } catch (e) {
    console.error("booking PATCH error", e);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
