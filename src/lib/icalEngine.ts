/**
 * VC Cottages — RFC 5545 iCalendar Engine
 * Handles bi-directional synchronization with external OTA platforms:
 * - Airbnb
 * - Booking.com
 * - Agoda
 * - MakeMyTrip
 * - Vrbo
 */

export interface ParsedIcalEvent {
  uid: string;
  summary: string;
  description?: string;
  startDate: string; // YYYY-MM-DD (check-in)
  endDate: string; // YYYY-MM-DD (check-out, non-inclusive)
  nights: number;
  status: "CONFIRMED" | "CANCELLED" | "TENTATIVE";
  rawStart?: string;
  rawEnd?: string;
}

export interface IcalExportBooking {
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  guestName?: string;
  source?: string | null;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
}

export interface IcalExportBlockedDate {
  date: string; // YYYY-MM-DD
  reason?: string | null;
}

/**
 * Format YYYY-MM-DD into RFC 5545 DATE value: YYYYMMDD
 */
export function formatIcalDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

/**
 * Parse various RFC 5545 date formats into normalized YYYY-MM-DD
 * Handles:
 * - 20261115
 * - 20261115T120000Z
 * - 20261115T120000
 * - TZID=...:20261115T120000
 */
export function parseIcalDate(rawVal: string): string | null {
  if (!rawVal) return null;
  const clean = rawVal.trim();

  // Extract the part after any parameter colon if present (e.g. TZID=Asia/Kolkata:20261115)
  const datePart = clean.includes(":") ? clean.split(":").pop() ?? clean : clean;

  const match = datePart.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!match) return null;

  const [, year, month, day] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return null;
  }
  return `${year}-${month}-${day}`;
}

function addDaysToIsoDate(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().split("T")[0];
}

function parseIcalDurationDays(rawVal: string): number | null {
  const match = rawVal.trim().match(/^P(?:(\d+)W)?(?:(\d+)D)?/i);
  if (!match) return null;
  const weeks = Number(match[1] || 0);
  const days = Number(match[2] || 0);
  const total = weeks * 7 + days;
  return total > 0 ? total : null;
}

/**
 * Calculate difference in whole nights between two YYYY-MM-DD dates
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  try {
    const d1 = new Date(`${checkIn}T00:00:00Z`);
    const d2 = new Date(`${checkOut}T00:00:00Z`);
    const diffMs = d2.getTime() - d1.getTime();
    const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights : 0;
  } catch {
    return 0;
  }
}

/**
 * Unfold RFC 5545 lines (lines beginning with space or tab continue the prior line)
 */
function unfoldIcal(rawContent: string): string[] {
  // Normalize CRLF to LF
  const normalized = rawContent.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawLines = normalized.split("\n");
  const lines: string[] = [];

  for (const line of rawLines) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      if (lines.length > 0) {
        lines[lines.length - 1] += line.slice(1);
      }
    } else if (line.trim().length > 0) {
      lines.push(line);
    }
  }

  return lines;
}

/**
 * Unescape RFC 5545 escaped characters
 */
function unescapeIcalText(text: string): string {
  return text
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

/**
 * Replace Unicode bullets/dashes and strip control characters so strict OTA XML/iCal parsers
 * (such as Agoda YCS) never reject valid UTF-8 export metadata.
 */
function sanitizeIcalAscii(text: string): string {
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, " ")
    .replace(/[\u00B7\u2022\u2013\u2014]/g, "-")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Escape text for RFC 5545 output
 */
function escapeIcalText(text: string): string {
  return sanitizeIcalAscii(text)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Fold lines to max 75 UTF-8 octets according to RFC 5545 without splitting multi-byte chars
 */
function foldLine(line: string): string {
  const byteLen = (s: string) => Buffer.byteLength(s, "utf8");
  if (byteLen(line) <= 75) return line;

  const parts: string[] = [];
  let current = "";
  let limit = 75;

  for (const ch of line) {
    if (byteLen(current + ch) > limit) {
      parts.push(current);
      current = " " + ch;
      limit = 75;
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts.join("\r\n");
}

/**
 * Parse an external iCalendar feed (.ics) from Airbnb, Booking.com, etc.
 */
export function parseIcalFeed(icsContent: string): ParsedIcalEvent[] {
  const lines = unfoldIcal(icsContent);
  const events: ParsedIcalEvent[] = [];

  let inEvent = false;
  let currentEvent: Partial<ParsedIcalEvent> & { durationDays?: number; [key: string]: any } = {};

  for (const line of lines) {
    const upper = line.toUpperCase().trim();

    if (upper === "BEGIN:VEVENT") {
      inEvent = true;
      currentEvent = { status: "CONFIRMED" };
      continue;
    }

    if (upper === "END:VEVENT") {
      const startDate = currentEvent.startDate;
      let endDate = currentEvent.endDate;
      if (startDate && !endDate && currentEvent.durationDays) {
        endDate = addDaysToIsoDate(startDate, currentEvent.durationDays);
      }

      if (inEvent && startDate && endDate && endDate > startDate) {
        const nights = calculateNights(startDate, endDate);
        if (nights > 0) {
          const cleanSummarySlug = (currentEvent.summary || "block")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 24);
          const uid =
            currentEvent.uid ||
            `evt-${startDate}-${endDate}-${cleanSummarySlug || "block"}`;

          events.push({
            uid,
            summary: currentEvent.summary || "Reserved on External Channel",
            description: currentEvent.description,
            startDate,
            endDate,
            nights,
            status: currentEvent.status || "CONFIRMED",
            rawStart: currentEvent.rawStart,
            rawEnd: currentEvent.rawEnd,
          });
        }
      }
      inEvent = false;
      currentEvent = {};
      continue;
    }

    if (!inEvent) continue;

    // Parse key-value (e.g. DTSTART;VALUE=DATE:20261115 or SUMMARY:Airbnb (HM1234))
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const propSignature = line.slice(0, colonIdx);
    const propValue = line.slice(colonIdx + 1);
    const propName = propSignature.split(";")[0].toUpperCase().trim();

    switch (propName) {
      case "UID":
        currentEvent.uid = propValue.trim();
        break;
      case "SUMMARY":
        currentEvent.summary = unescapeIcalText(propValue.trim());
        break;
      case "DESCRIPTION":
        currentEvent.description = unescapeIcalText(propValue.trim());
        break;
      case "DTSTART": {
        const parsed = parseIcalDate(propValue);
        if (parsed) {
          currentEvent.startDate = parsed;
          currentEvent.rawStart = propValue;
        }
        break;
      }
      case "DTEND": {
        const parsed = parseIcalDate(propValue);
        if (parsed) {
          currentEvent.endDate = parsed;
          currentEvent.rawEnd = propValue;
        }
        break;
      }
      case "DURATION": {
        const days = parseIcalDurationDays(propValue);
        if (days) {
          currentEvent.durationDays = days;
        }
        break;
      }
      case "STATUS": {
        const st = propValue.toUpperCase().trim();
        if (st === "CANCELLED") currentEvent.status = "CANCELLED";
        else if (st === "TENTATIVE") currentEvent.status = "TENTATIVE";
        else currentEvent.status = "CONFIRMED";
        break;
      }
    }
  }

  return events;
}

function formatSourceLabel(source?: string | null): string {
  const s = (source || "DIRECT").toUpperCase();
  if (s === "BOOKING_COM") return "Booking.com";
  if (s === "AGODA") return "Agoda";
  if (s === "AIRBNB") return "Airbnb";
  if (s === "MAKEMYTRIP" || s === "MMT") return "MakeMyTrip";
  if (s === "VRBO") return "Vrbo";
  if (s === "WALK_IN" || s === "PHONE" || s === "WHATSAPP") return "Direct Desk";
  return "Direct";
}

/**
 * Generate a standard RFC 5545 iCalendar feed for external platforms (Airbnb, Booking.com, Agoda)
 */
export function generateIcalFeed(options: {
  propertyName: string;
  propertyId: string;
  feedKind?: "VILLA" | "ROOM";
  bookings: IcalExportBooking[];
  blockedDates?: IcalExportBlockedDate[];
}): string {
  const { propertyName, propertyId, feedKind = "VILLA", bookings, blockedDates = [] } = options;
  const now = new Date();
  const dtStamp = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VC Cottages//Channel Sync Hub 2.0//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcalText(`VC Cottages - ${propertyName}`)}`,
    "X-WR-TIMEZONE:Asia/Kolkata",
  ];

  // 1. Add Bookings
  for (const b of bookings) {
    const start = formatIcalDate(b.checkIn);
    const end = formatIcalDate(b.checkOut);
    if (!start || !end || end <= start) continue;

    const isVillaBooking = (b.mode || "").toUpperCase() === "VILLA";
    const typeLabel = isVillaBooking ? "Entire Villa" : b.roomType || "Bedroom";
    const guestLabel = b.guestName ? ` - ${b.guestName}` : "";
    const originLabel = formatSourceLabel(b.source);
    const crossBlockHint =
      feedKind === "VILLA" && !isVillaBooking
        ? " (Entire Villa blocked by room booking)"
        : feedKind === "ROOM" && isVillaBooking
        ? " (All rooms blocked by Entire Villa booking)"
        : "";

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:vcc-${propertyId}-${b.confirmationCode}@vccottages.com`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${start}`);
    lines.push(`DTEND;VALUE=DATE:${end}`);
    lines.push(`SUMMARY:${escapeIcalText(`Reserved - ${typeLabel}${guestLabel}`)}`);
    lines.push(
      `DESCRIPTION:${escapeIcalText(
        `${originLabel} reservation at ${propertyName} (${b.nights} night${
          b.nights > 1 ? "s" : ""
        })${crossBlockHint} - Code: ${b.confirmationCode}`
      )}`
    );
    lines.push("STATUS:CONFIRMED");
    lines.push("TRANSP:OPAQUE");
    lines.push("END:VEVENT");
  }

  // 2. Add Blocked Dates
  if (blockedDates.length > 0) {
    const sortedDates = [...blockedDates].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    for (const block of sortedDates) {
      const start = formatIcalDate(block.date);
      const end = formatIcalDate(addDaysToIsoDate(block.date, 1));

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:vcc-block-${propertyId}-${start}@vccottages.com`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART;VALUE=DATE:${start}`);
      lines.push(`DTEND;VALUE=DATE:${end}`);
      lines.push(`SUMMARY:${escapeIcalText("Blocked - Not Available")}`);
      lines.push(
        `DESCRIPTION:${escapeIcalText(
          block.reason || "Blocked by host on VC Cottages"
        )}`
      );
      lines.push("STATUS:CONFIRMED");
      lines.push("TRANSP:OPAQUE");
      lines.push("END:VEVENT");
    }
  }

  // 3. If calendar is completely empty, add a non-blocking anchor event so strict OTA parsers (Booking.com) don't reject it as an empty/invalid calendar
  if (bookings.length === 0 && blockedDates.length === 0) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:vcc-init-${propertyId}@vccottages.com`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push("DTSTART;VALUE=DATE:20200101");
    lines.push("DTEND;VALUE=DATE:20200102");
    lines.push(`SUMMARY:${escapeIcalText(`VC Cottages - ${propertyName} Feed Active`)}`);
    lines.push("DESCRIPTION:Calendar synchronization active");
    lines.push("STATUS:CONFIRMED");
    lines.push("TRANSP:TRANSPARENT");
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  // Fold lines according to RFC 5545 and join with CRLF (including trailing CRLF)
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

