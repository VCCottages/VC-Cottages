import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { parseIcalFeed, ParsedIcalEvent } from "@/lib/icalEngine";
import { getProperty, type PropertyId } from "@/lib/cottage";

export const dynamic = "force-dynamic";

/**
 * Extract a friendly guest or reservation label from external iCal summary & description
 */
function extractGuestName(event: ParsedIcalEvent, platform: string): string {
  const summary = (event.summary || "").trim();
  const desc = (event.description || "").trim();

  // Try extracting name from summary
  // e.g. "Reserved - John Doe" or "John Doe (HM12345)" or "John Doe"
  const reservedMatch = summary.match(/Reserved\s*[-:—]?\s*(.+)/i);
  if (reservedMatch && reservedMatch[1] && !reservedMatch[1].toLowerCase().includes("not available")) {
    return reservedMatch[1].trim();
  }

  const parenMatch = summary.match(/^([A-Za-z\s]+)\s*\([A-Z0-9]+\)/i);
  if (parenMatch && parenMatch[1]) {
    return parenMatch[1].trim();
  }

  if (summary && !summary.toLowerCase().includes("not available") && !summary.toLowerCase().includes("closed") && !summary.toLowerCase().includes("airbnb") && !summary.toLowerCase().includes("booking.com")) {
    return summary;
  }

  // Look inside description for "Guest Name: ..."
  const guestDescMatch = desc.match(/Guest(?:\s+Name)?[:=]\s*([A-Za-z\s]+)/i);
  if (guestDescMatch && guestDescMatch[1]) {
    return guestDescMatch[1].trim();
  }

  const platformTitle =
    platform === "AIRBNB"
      ? "Airbnb"
      : platform === "BOOKING_COM"
      ? "Booking.com"
      : platform === "AGODA"
      ? "Agoda"
      : platform === "MAKEMYTRIP"
      ? "MakeMyTrip"
      : platform === "VRBO"
      ? "Vrbo"
      : "External OTA";

  return `${platformTitle} Guest`;
}

/**
 * POST /api/admin/channels/sync
 * Syncs one or all active channel feeds
 * Body: { feedId?: string }
 */
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const { feedId } = body;

    const [feeds, pricingRows] = await Promise.all([
      db.channelFeed.findMany({
        where: {
          ...(feedId ? { id: feedId } : { isActive: true }),
        },
      }),
      db.propertyPricing.findMany(),
    ]);

    const pricingMap = new Map(pricingRows.map((r) => [r.propertyId, r]));

    if (feeds.length === 0) {
      return NextResponse.json({
        message: "No active channel feeds found to sync",
        results: [],
      });
    }

    const results: any[] = [];
    let totalImported = 0;
    let totalUpdated = 0;
    let totalCancelled = 0;

    for (const feed of feeds) {
      try {
        // Fetch external iCal feed with timeout
        const response = await fetch(feed.icsUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            Accept: "text/calendar, text/plain, */*",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
          throw new Error(`External server returned HTTP ${response.status} ${response.statusText}`);
        }

        const icsText = await response.text();
        const parsedEvents = parseIcalFeed(icsText);

        const activeEvents = parsedEvents.filter(
          (e) => e.status !== "CANCELLED" && e.startDate && e.endDate
        );

        const activeUids = new Set(activeEvents.map((e) => e.uid));

        let feedImported = 0;
        let feedUpdated = 0;
        let feedCancelled = 0;

        // Find property dynamic pricing for baseline revenue estimate
        const property = getProperty(feed.propertyId as PropertyId);
        const dbPrice = pricingMap.get(feed.propertyId);
        const roomRates = (dbPrice?.roomRates as Record<string, number>) || {};
        const roomStarting = Object.values(roomRates).length > 0
          ? Math.min(...Object.values(roomRates))
          : property.pricing.roomNightFrom;
        const matchedRoomType = feed.roomType
          ? property.roomTypes.find(
              (rt) =>
                rt.id === feed.roomType ||
                rt.label.toLowerCase() === feed.roomType?.toLowerCase() ||
                feed.roomType?.toLowerCase().includes(rt.label.toLowerCase())
            )
          : undefined;
        const baseNightRate =
          feed.mode === "VILLA"
            ? (dbPrice?.villaNight ?? property.pricing.villaNight)
            : matchedRoomType && roomRates[matchedRoomType.id]
            ? roomRates[matchedRoomType.id]
            : matchedRoomType?.rate ??
              (feed.roomType && roomRates[feed.roomType] ? roomRates[feed.roomType] : roomStarting);

        for (const event of activeEvents) {
          const guestName = extractGuestName(event, feed.platform);
          const estimatedTotal = (event.nights || 1) * baseNightRate;
          const estimatedCommission = Math.round(
            estimatedTotal * (feed.commissionPercent / 100)
          );

          // Check if already exists by externalBookingId
          const existing = await db.booking.findFirst({
            where: {
              externalBookingId: event.uid,
            },
          });

          if (existing) {
            // Update dates and status if changed
            if (
              existing.checkIn !== event.startDate ||
              existing.checkOut !== event.endDate ||
              existing.status !== "CONFIRMED"
            ) {
              await db.booking.update({
                where: { id: existing.id },
                data: {
                  checkIn: event.startDate,
                  checkOut: event.endDate,
                  nights: event.nights,
                  status: "CONFIRMED",
                  cancellationReason: null,
                  cancelledAt: null,
                },
              });
              feedUpdated++;
            }
          } else {
            // Generate clean unique confirmation code
            const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
            const platformCode = feed.platform.slice(0, 3).toUpperCase();
            const confirmationCode = `EXT-${platformCode}-${suffix}`;

            await db.booking.create({
              data: {
                confirmationCode,
                propertyId: feed.propertyId,
                mode: feed.mode,
                roomType: feed.roomType,
                guestName,
                guestEmail: "ota-sync@vccottages.com",
                guestPhone: "N/A (OTA Booking)",
                checkIn: event.startDate,
                checkOut: event.endDate,
                nights: event.nights,
                guests: feed.mode === "VILLA" ? 4 : 2,
                baseAmount: estimatedTotal,
                extraGuestFee: 0,
                totalAmount: estimatedTotal,
                paymentPlan: "FULL",
                amountPaid: estimatedTotal,
                amountDue: 0,
                paymentStatus: "VERIFIED",
                status: "CONFIRMED",
                source: feed.platform,
                externalBookingId: event.uid,
                channelFeedId: feed.id,
                channelCommission: estimatedCommission,
                specialRequests: `Imported via ${feed.name} (${feed.platform})`,
              },
            });
            feedImported++;
          }
        }

        // Check for cancellations (bookings previously under this feed that are no longer in the calendar)
        const existingFeedBookings = await db.booking.findMany({
          where: {
            channelFeedId: feed.id,
            status: "CONFIRMED",
          },
          select: { id: true, externalBookingId: true },
        });

        for (const b of existingFeedBookings) {
          if (b.externalBookingId && !activeUids.has(b.externalBookingId)) {
            await db.booking.update({
              where: { id: b.id },
              data: {
                status: "CANCELLED",
                cancellationReason: `Cancelled on external platform (${feed.platform})`,
                cancelledAt: new Date(),
              },
            });
            feedCancelled++;
          }
        }

        // Update feed sync status
        await db.channelFeed.update({
          where: { id: feed.id },
          data: {
            lastSyncAt: new Date(),
            lastSyncStatus: "SUCCESS",
            lastSyncMessage: `Synced ${activeEvents.length} active reservation(s) (+${feedImported} new, ${feedUpdated} updated, ${feedCancelled} cancelled)`,
            syncCount: { increment: 1 },
          },
        });

        totalImported += feedImported;
        totalUpdated += feedUpdated;
        totalCancelled += feedCancelled;

        results.push({
          feedId: feed.id,
          name: feed.name,
          platform: feed.platform,
          status: "SUCCESS",
          activeReservations: activeEvents.length,
          imported: feedImported,
          updated: feedUpdated,
          cancelled: feedCancelled,
        });
      } catch (err: any) {
        console.error(`Sync error for feed ${feed.name}:`, err);

        await db.channelFeed.update({
          where: { id: feed.id },
          data: {
            lastSyncAt: new Date(),
            lastSyncStatus: "ERROR",
            lastSyncMessage: err.message || "Failed to sync calendar feed",
          },
        });

        results.push({
          feedId: feed.id,
          name: feed.name,
          platform: feed.platform,
          status: "ERROR",
          error: err.message || "Failed to fetch calendar",
        });
      }
    }

    return NextResponse.json({
      message: `Sync complete: ${totalImported} new, ${totalUpdated} updated, ${totalCancelled} cancelled`,
      totalImported,
      totalUpdated,
      totalCancelled,
      results,
    });
  } catch (error: any) {
    console.error("Error in channels sync API:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

