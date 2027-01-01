import crypto from "crypto";
import { db } from "@/lib/db";
import { parseIcalFeed, ParsedIcalEvent } from "@/lib/icalEngine";
import {
  getProperty,
  parseBookingRoomAllocations,
  type PropertyId,
} from "@/lib/cottage";

/**
 * Extract a friendly guest or reservation label from external iCal summary & description
 */
function extractGuestName(event: ParsedIcalEvent, platform: string): string {
  const summary = (event.summary || "").trim();
  const desc = (event.description || "").trim();

  const reservedMatch = summary.match(/Reserved\s*[-:—]?\s*(.+)/i);
  if (
    reservedMatch &&
    reservedMatch[1] &&
    !reservedMatch[1].toLowerCase().includes("not available")
  ) {
    return reservedMatch[1].trim();
  }

  const parenMatch = summary.match(/^([A-Za-z\s]+)\s*\([A-Z0-9]+\)/i);
  if (parenMatch && parenMatch[1]) {
    return parenMatch[1].trim();
  }

  const lowerSummary = summary.toLowerCase();
  if (
    summary &&
    !lowerSummary.includes("not available") &&
    !lowerSummary.includes("closed") &&
    !lowerSummary.includes("airbnb") &&
    !lowerSummary.includes("booking.com") &&
    lowerSummary !== "booked" &&
    lowerSummary !== "blocked" &&
    lowerSummary !== "unavailable" &&
    lowerSummary !== "reserved" &&
    lowerSummary !== "agoda"
  ) {
    return summary;
  }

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

async function formatHttpError(response: Response, platform: string): Promise<string> {
  const base = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ""}`;
  try {
    const text = await response.text();
    if (!text) return `External server returned ${base}`;

    try {
      const json = JSON.parse(text);
      const detail = json.detail || json.message || json.error || json.title;
      if (detail) {
        if (
          platform === "BOOKING_COM" &&
          String(detail).toLowerCase().includes("invalid token")
        ) {
          return `${base} (Invalid Token) — Your Booking.com iCal export link expired or was revoked. Copy a fresh Export Calendar link from Booking.com Extranet and update this feed.`;
        }
        return `${base}: ${detail}`;
      }
    } catch {
      // Plain text error body
    }

    return `${base}: ${text.slice(0, 140).replace(/\s+/g, " ").trim()}`;
  } catch {
    return `External server returned ${base}`;
  }
}

export interface SyncFeedResult {
  feedId: string;
  name: string;
  platform: string;
  status: "SUCCESS" | "ERROR";
  activeReservations?: number;
  imported?: number;
  updated?: number;
  cancelled?: number;
  error?: string;
}

export interface SyncAllResult {
  message: string;
  totalImported: number;
  totalUpdated: number;
  totalCancelled: number;
  results: SyncFeedResult[];
  skipped?: boolean;
}

/**
 * Synchronize one or all active external iCal channel feeds.
 * When `onlyIfStaleMinutes` is provided, only feeds whose `lastSyncAt` is null or
 * older than that threshold are polled (used by background auto-sync).
 */
export async function syncChannelFeeds(options?: {
  feedId?: string;
  propertyId?: string;
  onlyIfStaleMinutes?: number;
}): Promise<SyncAllResult> {
  const { feedId, propertyId, onlyIfStaleMinutes } = options ?? {};

  const staleCutoff =
    onlyIfStaleMinutes !== undefined
      ? new Date(Date.now() - onlyIfStaleMinutes * 60 * 1000)
      : null;

  const [feeds, pricingRows] = await Promise.all([
    db.channelFeed.findMany({
      where: {
        ...(feedId ? { id: feedId } : { isActive: true }),
        ...(propertyId && !feedId ? { propertyId } : {}),
        ...(staleCutoff
          ? {
              OR: [{ lastSyncAt: null }, { lastSyncAt: { lt: staleCutoff } }],
            }
          : {}),
      },
    }),
    db.propertyPricing.findMany(),
  ]);

  const pricingMap = new Map(pricingRows.map((r) => [r.propertyId, r]));

  if (feeds.length === 0) {
    return {
      message: staleCutoff
        ? "All active channel feeds are recently synced"
        : "No active channel feeds found to sync",
      totalImported: 0,
      totalUpdated: 0,
      totalCancelled: 0,
      results: [],
      skipped: Boolean(staleCutoff),
    };
  }

  // Phase 1: Fetch & parse all external iCal feeds in parallel without holding any DB connections.
  type FetchedFeed =
    | { ok: true; activeEvents: ParsedIcalEvent[] }
    | { ok: false; error: string };

  const fetched: FetchedFeed[] = new Array(feeds.length);
  const fetchConcurrency = Math.min(12, feeds.length);
  let nextFetchIndex = 0;

  await Promise.all(
    Array.from({ length: fetchConcurrency }, async () => {
      while (true) {
        const idx = nextFetchIndex++;
        if (idx >= feeds.length) break;
        const feed = feeds[idx];
        try {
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
            const errMsg = await formatHttpError(response, feed.platform);
            throw new Error(errMsg);
          }

          const icsText = await response.text();

          // Guard: ensure the response is a real iCalendar document, not an HTML login/error page.
          // Otherwise parsing 0 events would falsely cancel existing imported bookings.
          if (!icsText.toUpperCase().includes("BEGIN:VCALENDAR")) {
            throw new Error(
              "Invalid iCal response (missing BEGIN:VCALENDAR). Check that the feed URL is a public .ics export link."
            );
          }

          const parsedEvents = parseIcalFeed(icsText);
          const activeEvents = parsedEvents.filter(
            (e) =>
              e.status !== "CANCELLED" &&
              e.startDate &&
              e.endDate &&
              e.endDate > e.startDate &&
              e.startDate >= "2024-01-01"
          );
          fetched[idx] = { ok: true, activeEvents };
        } catch (err: any) {
          fetched[idx] = {
            ok: false,
            error: err?.message || "Failed to fetch calendar",
          };
        }
      }
    })
  );

  // Phase 2: Reconcile DB sequentially (uses 1 connection at a time, never hits Prisma's 5-connection pool limit).
  const applyOneFeed = async (
    feed: (typeof feeds)[number],
    fetchedFeed: FetchedFeed
  ): Promise<SyncFeedResult> => {
    try {
      if (!fetchedFeed.ok) {
        throw new Error(fetchedFeed.error);
      }

      const { activeEvents } = fetchedFeed;
      const activeUids = new Set(activeEvents.map((e) => e.uid));

      let feedImported = 0;
      let feedUpdated = 0;
      let feedCancelled = 0;

      const propId = (feed.propertyId === "vc-royal-blossom"
        ? "vc-royal-blossom"
        : "ooty-royal-misty") as PropertyId;
      const property = getProperty(propId);
      const dbPrice = pricingMap.get(propId);
      const roomRates = (dbPrice?.roomRates as Record<string, number>) || {};
      const roomStarting =
        Object.values(roomRates).length > 0
          ? Math.min(...Object.values(roomRates))
          : property.pricing.roomNightFrom;

      const parsedFeedAlloc = feed.roomType
        ? parseBookingRoomAllocations(feed.roomType, propId)
        : null;
      const parsedRtId = parsedFeedAlloc
        ? Object.keys(parsedFeedAlloc.countsByRoomTypeId)[0]
        : undefined;
      const matchedRoomType = parsedRtId
        ? property.roomTypes.find((rt) => rt.id === parsedRtId)
        : feed.roomType
        ? property.roomTypes.find(
            (rt) =>
              rt.id === feed.roomType ||
              rt.label.toLowerCase() === feed.roomType?.toLowerCase() ||
              feed.roomType?.toLowerCase().includes(rt.label.toLowerCase())
          )
        : undefined;
      const baseNightRate =
        feed.mode.toUpperCase() === "VILLA"
          ? dbPrice?.villaNight ?? property.pricing.villaNight
          : matchedRoomType && roomRates[matchedRoomType.id]
          ? roomRates[matchedRoomType.id]
          : matchedRoomType?.rate ??
            (feed.roomType && roomRates[feed.roomType]
              ? roomRates[feed.roomType]
              : roomStarting);

      const normalizedMode = feed.mode.toUpperCase() === "ROOM" ? "ROOM" : "VILLA";
      const normalizedRoomType = normalizedMode === "ROOM" ? feed.roomType : null;

      for (const event of activeEvents) {
        const guestName = extractGuestName(event, feed.platform);
        const estimatedTotal = (event.nights || 1) * baseNightRate;
        const estimatedCommission = Math.round(
          estimatedTotal * (feed.commissionPercent / 100)
        );

        const existing =
          (await db.booking.findFirst({
            where: {
              channelFeedId: feed.id,
              externalBookingId: event.uid,
            },
          })) ??
          (await db.booking.findFirst({
            where: {
              propertyId: propId,
              source: feed.platform,
              channelFeedId: null,
              externalBookingId: event.uid,
            },
          }));

        if (existing) {
          if (
            existing.checkIn !== event.startDate ||
            existing.checkOut !== event.endDate ||
            existing.status !== "CONFIRMED" ||
            existing.channelFeedId !== feed.id ||
            existing.propertyId !== propId ||
            existing.mode !== normalizedMode ||
            (existing.roomType ?? null) !== (normalizedRoomType ?? null) ||
            existing.source !== feed.platform
          ) {
            await db.booking.update({
              where: { id: existing.id },
              data: {
                propertyId: propId,
                mode: normalizedMode,
                roomType: normalizedRoomType,
                source: feed.platform,
                checkIn: event.startDate,
                checkOut: event.endDate,
                nights: event.nights,
                status: "CONFIRMED",
                channelFeedId: feed.id,
                cancellationReason: null,
                cancelledAt: null,
              },
            });
            feedUpdated++;
          }
        } else {
          const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
          const platformCode = feed.platform.slice(0, 3).toUpperCase();
          const confirmationCode = `EXT-${platformCode}-${suffix}`;

          await db.booking.create({
            data: {
              confirmationCode,
              propertyId: propId,
              mode: normalizedMode,
              roomType: normalizedRoomType,
              guestName,
              guestEmail: "ota-sync@vccottages.com",
              guestPhone: "N/A (OTA Booking)",
              checkIn: event.startDate,
              checkOut: event.endDate,
              nights: event.nights,
              guests: normalizedMode === "VILLA" ? property.includedGuests : 2,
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

      await db.channelFeed.update({
        where: { id: feed.id },
        data: {
          lastSyncAt: new Date(),
          lastSyncStatus: "SUCCESS",
          lastSyncMessage: `Synced ${activeEvents.length} active reservation(s) (+${feedImported} new, ${feedUpdated} updated, ${feedCancelled} cancelled)`,
          syncCount: { increment: 1 },
        },
      });

      return {
        feedId: feed.id,
        name: feed.name,
        platform: feed.platform,
        status: "SUCCESS",
        activeReservations: activeEvents.length,
        imported: feedImported,
        updated: feedUpdated,
        cancelled: feedCancelled,
      };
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

      return {
        feedId: feed.id,
        name: feed.name,
        platform: feed.platform,
        status: "ERROR",
        error: err.message || "Failed to fetch calendar",
      };
    }
  };

  const results: SyncFeedResult[] = new Array(feeds.length);
  for (let i = 0; i < feeds.length; i++) {
    results[i] = await applyOneFeed(feeds[i], fetched[i]);
  }

  let totalImported = 0;
  let totalUpdated = 0;
  let totalCancelled = 0;
  for (const res of results) {
    totalImported += res.imported ?? 0;
    totalUpdated += res.updated ?? 0;
    totalCancelled += res.cancelled ?? 0;
  }

  return {
    message: `Sync complete: ${totalImported} new, ${totalUpdated} updated, ${totalCancelled} cancelled`,
    totalImported,
    totalUpdated,
    totalCancelled,
    results,
  };
}
