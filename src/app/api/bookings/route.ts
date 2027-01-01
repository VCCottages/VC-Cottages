import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  eachNight, nightsBetween, todayIST,
  minNightsFor, type BookingMode,
  getProperty, type PropertyId,
  type RoomSelectionItem,
  normalizeRoomSelections,
  totalSelectedRooms,
  formatRoomTypeSummary,
  parseBookingRoomAllocations,
} from "@/lib/cottage";
import { calculateDynamicQuote, DEFAULT_PRICING, PropertyPricingData, SeasonalRuleData } from "@/lib/pricingEngine";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { syncChannelFeeds } from "@/lib/channelSync";
import { sendBookingConfirmationEmail, sendHostNewBookingAlertEmail } from "@/lib/email";
import { sendPushNotificationToAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

// GET /api/bookings → host list (guest PII — host only)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const bookings = await db.booking.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ bookings });
  } catch (e) {
    console.error("bookings GET error", e);
    return NextResponse.json({ bookings: [] }, { status: 500 });
  }
}

// POST /api/bookings → create a booking (server re-validates + re-prices)
export async function POST(req: NextRequest) {
  try {
    const hostUser = isHost(req);
    const body = await req.json();
    const propertyId: PropertyId = body.propertyId === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";
    const prop = getProperty(propertyId);
    const roomsTotal = prop.bedrooms;

    const mode: BookingMode = body.mode === "ROOM" || body.mode === "room" ? "room" : "villa";
    const checkIn: string = body.checkIn;
    const checkOut: string = body.checkOut;
    const guests: number = Number(body.guests);
    const guestName: string = String(body.guestName ?? "").trim();
    let guestEmail: string = String(body.guestEmail ?? "").trim();
    const guestPhone: string = String(body.guestPhone ?? "").trim();
    const specialRequests: string = String(body.specialRequests ?? "").trim().slice(0, 1000);
    const paymentPlan: "FULL" | "ADVANCE" = body.paymentPlan === "ADVANCE" ? "ADVANCE" : "FULL";
    const roomTypeId: string | undefined = typeof body.roomTypeId === "string" ? body.roomTypeId : undefined;
    // UPI manual verification — guest pays the cottage UPI ID and types the UTR reference
    const upiRef: string = String(body.upiRef ?? "").trim().toUpperCase().slice(0, 40);
    if (!hostUser && upiRef && !/^[A-Z0-9-]{6,40}$/.test(upiRef)) {
      return NextResponse.json({ error: "That UPI reference number doesn't look right — please copy it from your UPI app." }, { status: 400 });
    }

    // Resolve and validate single- or multi-room selection for ROOM mode
    let roomSelections: RoomSelectionItem[] = [];
    if (mode === "room") {
      if (Array.isArray(body.roomSelections)) {
        const rawCounts = new Map<string, number>();
        for (const item of body.roomSelections) {
          if (!item || typeof item.roomTypeId !== "string") {
            return NextResponse.json({ error: "Invalid room selection." }, { status: 400 });
          }
          const rt = prop.roomTypes.find((r) => r.id === item.roomTypeId);
          if (!rt) {
            return NextResponse.json({ error: `Room type "${item.roomTypeId}" does not belong to ${prop.shortName}.` }, { status: 400 });
          }
          const qty = Number(item.quantity);
          if (!Number.isInteger(qty) || qty < 0) {
            return NextResponse.json({ error: "Invalid room quantity." }, { status: 400 });
          }
          if (qty > 0) {
            rawCounts.set(rt.id, (rawCounts.get(rt.id) ?? 0) + qty);
          }
        }
        for (const [rtId, qty] of rawCounts) {
          const rt = prop.roomTypes.find((r) => r.id === rtId)!;
          if (qty > rt.count) {
            return NextResponse.json(
              { error: `Only ${rt.count} ${rt.label} room${rt.count > 1 ? "s" : ""} exist at ${prop.shortName}.` },
              { status: 400 }
            );
          }
        }
        roomSelections = normalizeRoomSelections(
          Array.from(rawCounts.entries()).map(([id, quantity]) => ({ roomTypeId: id, quantity })),
          propertyId
        );
        if (totalSelectedRooms(roomSelections) < 1) {
          return NextResponse.json({ error: "Please select at least one room." }, { status: 400 });
        }
      } else if (roomTypeId) {
        const matched = prop.roomTypes.find((r) => r.id === roomTypeId);
        if (!matched) {
          return NextResponse.json({ error: `Invalid room type for ${prop.shortName}.` }, { status: 400 });
        }
        roomSelections = [{ roomTypeId: matched.id, quantity: 1 }];
      } else {
        roomSelections = prop.roomTypes[0] ? [{ roomTypeId: prop.roomTypes[0].id, quantity: 1 }] : [];
      }
    }
    const totalRoomsRequested = mode === "room" ? totalSelectedRooms(roomSelections) : roomsTotal;
    if (mode === "room" && (totalRoomsRequested < 1 || totalRoomsRequested > roomsTotal)) {
      return NextResponse.json(
        { error: `Please select 1–${roomsTotal} bedrooms for ${prop.shortName}.` },
        { status: 400 }
      );
    }

    // validations
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut ?? "")) {
      return NextResponse.json({ error: "Invalid dates." }, { status: 400 });
    }
    if (!guestName || guestName.length < 2) {
      return NextResponse.json({ error: "Guest name is required." }, { status: 400 });
    }
    if (!guestEmail && hostUser) {
      guestEmail = `${guestPhone.replace(/[^\d]/g, "") || "host-walkin"}@direct.vccottages.com`;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guestEmail)) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (!/^[+\d][\d\s-]{8,}$/.test(guestPhone)) {
      return NextResponse.json({ error: "Valid phone number is required." }, { status: 400 });
    }
    if (!Number.isInteger(guests) || guests < 1) {
      return NextResponse.json(
        { error: "Adults must be at least 1." },
        { status: 400 }
      );
    }
    const today = todayIST();
    if (!hostUser && checkIn <= today) {
      return NextResponse.json({ error: "Check-in must be a future date." }, { status: 400 });
    }
    if (hostUser && checkIn < "2020-01-01") {
      return NextResponse.json({ error: "Check-in date is out of range." }, { status: 400 });
    }
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < minNightsFor(mode, propertyId) || nights > prop.maxNights) {
      return NextResponse.json(
        { error: `Stay must be ${minNightsFor(mode, propertyId)}–${prop.maxNights} nights.` },
        { status: 400 }
      );
    }

    // Refresh stale OTA channel feeds for this property before checking inventory conflicts.
    // Keep the sync alive via `after()` if it exceeds 2.5s so no feed gets frozen mid-update on serverless.
    const syncPromise = syncChannelFeeds({ propertyId, onlyIfStaleMinutes: 5 }).catch((err) =>
      console.error("Pre-booking channel sync error:", err)
    );
    after(async () => {
      await syncPromise;
    });
    await Promise.race([
      syncPromise,
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);

    // per-night inventory and dynamic pricing data for this property
    const [blocked, bookings, dbPricing, seasonalRules] = await Promise.all([
      db.blockedDate.findMany({
        where: { propertyId: { in: ["all", propertyId] } },
        select: { date: true },
      }),
      db.booking.findMany({
        where: { status: "CONFIRMED", checkOut: { gte: checkIn }, checkIn: { lte: checkOut } },
        select: { mode: true, roomType: true, checkIn: true, checkOut: true, propertyId: true, confirmationCode: true },
      }),
      db.propertyPricing.findUnique({ where: { propertyId } }),
      db.seasonalRule.findMany({ where: { isActive: true } }),
    ]);

    const propBookings = bookings.filter((b) => {
      if (b.propertyId) return b.propertyId === propertyId;
      const isBlossom =
        b.roomType?.includes("Royal Blossom") ||
        b.confirmationCode?.includes("-RB-");
      return propertyId === "vc-royal-blossom" ? isBlossom : !isBlossom;
    });

    const blockedSet = new Set(blocked.map((b) => b.date));
    const roomSold = new Map<string, number>();
    const roomTypeSold = new Map<string, number>();
    const villaNights = new Set<string>();

    for (const b of propBookings) {
      const isRoomBooking = b.mode?.toUpperCase() === "ROOM";
      if (isRoomBooking) {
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

    // per-night conflict check — a checkout day frees the night for a new check-in
    let conflict = false;
    let conflictMsg = "";
    for (const n of eachNight(checkIn, checkOut)) {
      if (blockedSet.has(n)) {
        conflict = true;
        conflictMsg = "Some of those dates are currently blocked. Please choose different dates.";
        break;
      }
      if (mode === "villa") {
        if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= 1) {
          conflict = true;
          conflictMsg = "Some bedrooms on those nights are already booked, so the entire villa isn't available then. Try different dates or book individual bedrooms.";
          break;
        }
      } else {
        const soldTotal = roomSold.get(n) ?? 0;
        if (villaNights.has(n) || soldTotal >= roomsTotal) {
          conflict = true;
          conflictMsg = "All bedrooms are already booked on some of those nights. Please choose different dates.";
          break;
        }
        const availTotal = Math.max(0, roomsTotal - soldTotal);
        if (totalRoomsRequested > availTotal) {
          conflict = true;
          conflictMsg = `Only ${availTotal} bedroom${availTotal === 1 ? " is" : "s are"} available on ${n}. Please select fewer rooms or different dates.`;
          break;
        }
        for (const sel of roomSelections) {
          const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId);
          if (!rt) continue;
          const typeKey = `${n}::${rt.id}`;
          const currentCount = roomTypeSold.get(typeKey) ?? 0;
          const remainingCat = Math.max(0, rt.count - currentCount);
          if (sel.quantity > remainingCat) {
            conflict = true;
            conflictMsg =
              remainingCat === 0
                ? `All ${rt.label} rooms are already booked for those dates. Please choose a different bedroom or dates.`
                : `Only ${remainingCat} ${rt.label} room${remainingCat === 1 ? " is" : "s are"} available for those dates.`;
            break;
          }
        }
        if (conflict) break;
      }
    }
    if (conflict) {
      return NextResponse.json({ error: conflictMsg }, { status: 409 });
    }

    // authoritative pricing with dynamic seasonal & weekend rules — never trust client amounts
    const pricingConfig: PropertyPricingData = dbPricing
      ? {
        propertyId,
        villaNight: dbPricing.villaNight,
        roomRates: (dbPricing.roomRates as Record<string, number>) || {},
        extraGuestFee: dbPricing.extraGuestFee,
        extraMattressFee: dbPricing.extraMattressFee,
        villaIncludedGuests: dbPricing.villaIncludedGuests,
        villaMaxGuests: dbPricing.villaMaxGuests,
        roomMaxGuests: dbPricing.roomMaxGuests,
        advancePercent: dbPricing.advancePercent,
        weekendPricingActive: dbPricing.weekendPricingActive,
        weekendType: dbPricing.weekendType as any,
        weekendValue: dbPricing.weekendValue,
        weekendDays: dbPricing.weekendDays,
      }
      : { ...DEFAULT_PRICING[propertyId] };

    const activeMaxGuests =
      mode === "room"
        ? pricingConfig.roomMaxGuests * totalRoomsRequested
        : pricingConfig.villaMaxGuests;
    if (guests > activeMaxGuests) {
      return NextResponse.json(
        { error: `Adults must be 1–${activeMaxGuests} for this stay.` },
        { status: 400 }
      );
    }

    const formattedRules: SeasonalRuleData[] = seasonalRules.map((r) => ({
      id: r.id,
      name: r.name,
      propertyId: r.propertyId,
      startDate: r.startDate,
      endDate: r.endDate,
      ruleType: r.ruleType as any,
      percentageChange: r.percentageChange,
      villaNightOverride: r.villaNightOverride,
      roomRatesOverride: r.roomRatesOverride as any,
      minNights: r.minNights,
      weekendsOnly: r.weekendsOnly,
      isActive: r.isActive,
      color: r.color,
      notes: r.notes,
    }));

    const quote = calculateDynamicQuote(
      checkIn,
      checkOut,
      guests,
      mode,
      roomSelections[0]?.roomTypeId ?? roomTypeId,
      propertyId,
      pricingConfig,
      formattedRules,
      mode === "room" ? roomSelections : undefined
    );

    if (!quote) {
      return NextResponse.json(
        { error: "Selected dates or guest count do not meet the stay requirements for this period." },
        { status: 400 }
      );
    }

    if (quote.minNightsRequired && nights < quote.minNightsRequired) {
      return NextResponse.json(
        { error: `A minimum stay of ${quote.minNightsRequired} nights is required for these selected dates (Peak / Seasonal policy).` },
        { status: 400 }
      );
    }

    // payment split — advance = 25% of total (rounded), balance at check-in
    const totalAmount = hostUser && body.customTotalAmount !== undefined && Number(body.customTotalAmount) >= 0
      ? Number(body.customTotalAmount)
      : quote.totalAmount;

    const baseAmount = hostUser && body.customBaseAmount !== undefined && Number(body.customBaseAmount) >= 0
      ? Number(body.customBaseAmount)
      : quote.baseAmount;

    const extraGuestFee = hostUser && body.customExtraFee !== undefined && Number(body.customExtraFee) >= 0
      ? Number(body.customExtraFee)
      : quote.extraGuestFee;

    const amountPaid = hostUser && body.amountPaid !== undefined && Number(body.amountPaid) >= 0
      ? Number(body.amountPaid)
      : (paymentPlan === "ADVANCE" ? quote.advanceAmount : totalAmount);

    const amountDue = Math.max(0, totalAmount - amountPaid);
    const source = hostUser && body.source ? String(body.source).toUpperCase() : "DIRECT";
    const paymentStatus = hostUser && body.paymentStatus ? String(body.paymentStatus).toUpperCase() : "PENDING";
    const externalBookingId =
      hostUser && typeof body.externalBookingId === "string" && body.externalBookingId.trim()
        ? body.externalBookingId.trim().slice(0, 80)
        : null;
    const channelCommission =
      hostUser && body.channelCommission !== undefined && Number(body.channelCommission) >= 0
        ? Math.round(Number(body.channelCommission))
        : 0;
    const internalNotes =
      hostUser && typeof body.internalNotes === "string" && body.internalNotes.trim()
        ? body.internalNotes.trim().slice(0, 1000)
        : null;

    const prefix = propertyId === "vc-royal-blossom" ? "VC-RB" : "VC-RM";
    const confirmationCode = `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const formattedRoomType =
      mode === "room"
        ? formatRoomTypeSummary(roomSelections, propertyId)
        : `Entire Villa · ${prop.name}`;

    const booking = await db.booking.create({
      data: {
        confirmationCode,
        propertyId: propertyId === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty",
        mode: mode === "room" ? "ROOM" : "VILLA",
        roomType: formattedRoomType,
        guestName,
        guestEmail,
        guestPhone,
        checkIn,
        checkOut,
        nights: quote.nights,
        guests,
        baseAmount,
        extraGuestFee,
        totalAmount,
        paymentPlan,
        amountPaid,
        amountDue,
        upiRef: upiRef || null,
        paymentStatus,
        status: "CONFIRMED",
        source,
        externalBookingId,
        channelCommission,
        specialRequests: specialRequests || null,
        internalNotes,
      },
    });

    // Auto-mail booking confirmation to guest (unless host explicitly skipped, e.g. walk-in)
    const shouldSendGuestEmail = Boolean(booking.guestEmail) && (!hostUser || body.skipEmail !== true);
    if (shouldSendGuestEmail && !booking.guestEmail.endsWith("@direct.vccottages.com")) {
      sendBookingConfirmationEmail({
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        confirmationCode: booking.confirmationCode,
        mode: booking.mode,
        roomType: booking.roomType,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        guests: booking.guests,
        totalAmount: booking.totalAmount,
        amountPaid: booking.amountPaid,
        amountDue: booking.amountDue,
        paymentPlan: booking.paymentPlan,
        paymentStatus: booking.paymentStatus,
      }).catch((err) => console.error("Booking email dispatch error:", err));
    }

    // Auto-mail booking notification alert to host
    sendHostNewBookingAlertEmail({
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      confirmationCode: booking.confirmationCode,
      mode: booking.mode,
      roomType: booking.roomType,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: booking.nights,
      guests: booking.guests,
      totalAmount: booking.totalAmount,
      amountPaid: booking.amountPaid,
      amountDue: booking.amountDue,
      paymentPlan: booking.paymentPlan,
      upiRef: booking.upiRef,
      specialRequests: booking.specialRequests,
    }).catch((err) => console.error("Host booking alert email error:", err));

    // Instant web push alert to host PWA
    sendPushNotificationToAdmins({
      title: "New Booking Received! 🏡",
      body: `${booking.guestName} booked ${booking.mode === "ROOM" ? (booking.roomType || "Room") : "Entire Villa"} · ${booking.nights}N (₹${booking.totalAmount.toLocaleString("en-IN")})`,
      url: "/admin#bookings",
      tag: `booking-${booking.id}`,
      data: { bookingId: booking.id, code: booking.confirmationCode },
    }).catch((err) => console.error("Host push notification error:", err));

    return NextResponse.json({
      booking: {
        id: booking.id,
        confirmationCode: booking.confirmationCode,
        propertyId: booking.propertyId,
        mode: booking.mode,
        roomType: booking.roomType,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests,
        baseAmount: booking.baseAmount,
        extraGuestFee: booking.extraGuestFee,
        totalAmount: booking.totalAmount,
        nights: booking.nights,
        paymentPlan: booking.paymentPlan,
        amountPaid: booking.amountPaid,
        amountDue: booking.amountDue,
        upiRef: booking.upiRef,
        paymentStatus: booking.paymentStatus,
        status: booking.status,
        source: booking.source,
        externalBookingId: booking.externalBookingId,
        channelCommission: booking.channelCommission,
        specialRequests: booking.specialRequests,
        internalNotes: booking.internalNotes,
        checkedInAt: booking.checkedInAt,
        checkedOutAt: booking.checkedOutAt,
        reviewEmailSentAt: booking.reviewEmailSentAt,
        createdAt: booking.createdAt,
      },
    });
  } catch (e) {
    console.error("bookings POST error", e);
    return NextResponse.json({ error: "Server error — please try again." }, { status: 500 });
  }
}
