// Seed Ooty Royal Mist Retreat with realistic demo data:
// - upcoming villa booking (near weekend), a room booking midweek, a far-future villa booking
// - blocked dates (owner hold) around next weekend
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function nextFriday(): Date {
  const d = new Date();
  const add = (5 - d.getDay() + 7) % 7 || 7; // upcoming Friday (tomorrow if today is Friday)
  d.setDate(d.getDate() + add);
  return d;
}

// Pricing mirrors src/lib/cottage.ts (ROOM_TYPES rate cards)
const VILLA_NIGHT = 25000;
const GF_ROOM_NIGHT = 3500; // Ground Floor Bedroom rate card

async function main() {
  const count = await db.booking.count();
  if (count > 0) {
    console.log(`Bookings already exist (${count}) — skipping seed.`);
    return;
  }

  // Upcoming weekend villa booking: Fri → Sun (2 nights, 8 guests)
  const fri = nextFriday();
  const sun = new Date(fri);
  sun.setDate(sun.getDate() + 2);

  // Far-future villa booking: +6 weeks Mon → Thu (3 nights, 12 guests incl. 2 extra)
  const farIn = new Date();
  farIn.setDate(farIn.getDate() + 42);
  const farOut = new Date(farIn);
  farOut.setDate(farOut.getDate() + 3);

  // Midweek room booking: +2 weeks Tue → Thu (2 nights, 2 guests)
  const roomIn = new Date();
  roomIn.setDate(roomIn.getDate() + 14);
  const roomOut = new Date(roomIn);
  roomOut.setDate(roomOut.getDate() + 2);

  const villaTotal1 = 2 * VILLA_NIGHT + 0; // up to 20 members included
  const villaTotal2 = 3 * VILLA_NIGHT + 0; // 12 members — extra beds free
  const roomTotal = 2 * GF_ROOM_NIGHT + 0; // 2 guests, ground-floor rate card

  const bookings = [
    {
      confirmationCode: "ORM-7K2M9X",
      mode: "VILLA",
      guestName: "Priya Sharma",
      guestEmail: "priya.sharma@example.com",
      guestPhone: "+91 98111 22334",
      checkIn: iso(fri),
      checkOut: iso(sun),
      nights: 2,
      guests: 8,
      baseAmount: 2 * VILLA_NIGHT,
      extraGuestFee: 0,
      totalAmount: villaTotal1,
      status: "CONFIRMED",
      specialRequests: "Anniversary — cake on arrival if possible 🎂",
    },
    {
      confirmationCode: "ORM-QW3N8P",
      mode: "VILLA",
      guestName: "Rohan Mehta",
      guestEmail: "rohan.m@example.com",
      guestPhone: "+91 98220 45678",
      checkIn: iso(farIn),
      checkOut: iso(farOut),
      nights: 3,
      guests: 12,
      baseAmount: 3 * VILLA_NIGHT,
      extraGuestFee: 0,
      totalAmount: villaTotal2,
      status: "CONFIRMED",
      specialRequests: "Workation — need the fast Wi-Fi and desks in two rooms.",
    },
    {
      confirmationCode: "ORM-PL5T2R",
      mode: "ROOM",
      roomType: "Ground Floor Bedroom",
      guestName: "Ananya Iyer",
      guestEmail: "ananya.iyer@example.com",
      guestPhone: "+91 99001 12345",
      checkIn: iso(roomIn),
      checkOut: iso(roomOut),
      nights: 2,
      guests: 2,
      baseAmount: 2 * GF_ROOM_NIGHT,
      extraGuestFee: 0,
      totalAmount: roomTotal,
      status: "CONFIRMED",
      specialRequests: "Ground-floor room please — breakfast on the house.",
    },
  ];

  for (const b of bookings) {
    await db.booking.create({ data: b });
  }

  // Owner hold on the Sunday after next weekend
  const hold = new Date(sun);
  hold.setDate(hold.getDate() + 7);
  await db.blockedDate.upsert({
    where: { propertyId_date: { propertyId: "all", date: iso(hold) } },
    update: {},
    create: { propertyId: "all", date: iso(hold), reason: "Owner maintenance" },
  });

  await db.inquiry.create({
    data: {
      name: "Karan Malhotra",
      email: "karan.malhotra@example.com",
      phone: "+91 98765 11223",
      message:
        "Hi! We're 8 colleagues looking at a corporate offsite in the first week of December. Can you host a group of 8, and do you offer meal packages? Thanks!",
    },
  });

  console.log("Seeded:", {
    bookings: bookings.length,
    blockedDate: iso(hold),
    inquiries: 1,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
