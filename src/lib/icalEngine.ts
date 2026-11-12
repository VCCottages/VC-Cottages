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
  return `${year}-${month}-${day}`;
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
    return nights > 0 ? nights : 1;
  } catch {
    return 1;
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
 * Escape text for RFC 5545 output
 */
function escapeIcalText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Fold lines to max 75 characters according to RFC 5545
 */
function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  parts.push(line.slice(0, 75));
  let rest = line.slice(75);
  while (rest.length > 0) {
    parts.push(" " + rest.slice(0, 74));
    rest = rest.slice(74);
  }
  return parts.join("\r\n");
}

/**
 * Parse an external iCalendar feed (.ics) from Airbnb, Booking.com, etc.
 */
export function parseIcalFeed(icsContent: string): ParsedIcalEvent[] {
  const lines = unfoldIcal(icsContent);
  const events: ParsedIcalEvent[] = [];

  let inEvent = false;
  let currentEvent: Partial<ParsedIcalEvent> & { [key: string]: any } = {};

  for (const line of lines) {
    const upper = line.toUpperCase().trim();

    if (upper === "BEGIN:VEVENT") {
      inEvent = true;
      currentEvent = { status: "CONFIRMED" };
      continue;
    }

    if (upper === "END:VEVENT") {
      if (inEvent && currentEvent.startDate && currentEvent.endDate) {
        const uid =
          currentEvent.uid ||
          `evt-${currentEvent.startDate}-${Math.random().toString(36).slice(2, 9)}`;
        const nights = calculateNights(
          currentEvent.startDate,
          currentEvent.endDate
        );

        events.push({
          uid,
          summary: currentEvent.summary || "Reserved on External Channel",
          description: currentEvent.description,
          startDate: currentEvent.startDate,
          endDate: currentEvent.endDate,
          nights,
          status: currentEvent.status || "CONFIRMED",
          rawStart: currentEvent.rawStart,
          rawEnd: currentEvent.rawEnd,
        });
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

/**
 * Generate a standard RFC 5545 iCalendar feed for external platforms (Airbnb, Booking.com)
 */
export function generateIcalFeed(options: {
  propertyName: string;
  propertyId: string;
  bookings: IcalExportBooking[];
  blockedDates?: IcalExportBlockedDate[];
}): string {
  const { propertyName, propertyId, bookings, blockedDates = [] } = options;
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
    const typeLabel = b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Bedroom";
    const guestLabel = b.guestName ? ` · ${b.guestName}` : "";

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:vcc-${propertyId}-${b.confirmationCode}@vccottages.com`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${start}`);
    lines.push(`DTEND;VALUE=DATE:${end}`);
    lines.push(`SUMMARY:${escapeIcalText(`Reserved - ${typeLabel}${guestLabel}`)}`);
    lines.push(
      `DESCRIPTION:${escapeIcalText(
        `Direct reservation at ${propertyName} (${b.nights} night${
          b.nights > 1 ? "s" : ""
        }) · Code: ${b.confirmationCode}`
      )}`
    );
    lines.push("STATUS:CONFIRMED");
    lines.push("TRANSP:OPAQUE");
    lines.push("END:VEVENT");
  }

  // 2. Add Blocked Dates (grouped into single consecutive ranges where possible or individual days)
  if (blockedDates.length > 0) {
    // Sort blocked dates
    const sortedDates = [...blockedDates].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    for (const block of sortedDates) {
      const start = formatIcalDate(block.date);
      // Next day for DTEND
      const nextDayDate = new Date(`${block.date}T00:00:00Z`);
      nextDayDate.setUTCDate(nextDayDate.getUTCDate() + 1);
      const end = formatIcalDate(nextDayDate.toISOString().split("T")[0]);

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

  // Fold lines according to RFC 5545 and join with CRLF
  return lines.map(foldLine).join("\r\n");
}

