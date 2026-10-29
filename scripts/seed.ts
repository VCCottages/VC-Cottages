// Seed Cedarwood Haven with realistic demo data:
// - a past booking, an upcoming booking (near weekend), a far-future booking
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

async function main() {
  const count = await db.booking.count();
  if (count > 0) {
    console.log(`Bookings already exist (${count}) — skipping seed.`);
    return;
  }

  // Upcoming weekend booking: Fri → Sun (2 nights)
  const fri = nextFriday();
  const sun = new Date(fri);
  sun.setDate(sun.getDate() + 2);

  // Far-future booking: +6 weeks Mon → Thu
  const farIn = new Date();
  farIn.setDate(farIn.getDate() + 42);
  const farOut = new Date(farIn);
  farOut.setDate(farOut.getDate() + 3);

  // Past booking for revenue stats
  const pastIn = new Date();
  pastIn.setDate(pastIn.getDate() - 21);
  const pastOut = new Date(pastIn);
  pastOut.setDate(pastOut.getDate() + 2);

  const bookings = [
    {
      confirmationCode: "CED-7K2M9X",
      guestName: "Priya Sharma",
      guestEmail: "priya.sharma@example.com",
      guestPhone: "+91 98111 22334",
      checkIn: iso(fri),
      checkOut: iso(sun),
      nights: 2,
      guests: 4,
      baseAmount: 2 * 9800,
      cleaningFee: 1200,
      serviceFee: Math.round(2 * 9800 * 0.08),
      extraGuestFee: 0,
      totalAmount: 2 * 9800 + 1200 + Math.round(2 * 9800 * 0.08),
      status: "CONFIRMED",
      specialRequests: "Anniversary — cake on arrival if possible 🎂",
    },
    {
      confirmationCode: "CED-QW3N8P",
      guestName: "Rohan Mehta",
      guestEmail: "rohan.m@example.com",
      guestPhone: "+91 98220 45678",
      checkIn: iso(farIn),
      checkOut: iso(farOut),
      nights: 3,
      guests: 6,
      baseAmount: 9800 + 8500 + 8500,
      cleaningFee: 1200,
      serviceFee: Math.round((9800 + 17000 + 2 * 800 * 3) * 0.08),
      extraGuestFee: 2 * 800 * 3,
      totalAmount: 9800 + 17000 + 1200 + Math.round((9800 + 17000 + 2 * 800 * 3) * 0.08) + 2 * 800 * 3,
      status: "CONFIRMED",
      specialRequests: "Workation — need the loft desk and printer access.",
    },
    {
      confirmationCode: "CED-PL5T2R",
      guestName: "Ananya Iyer",
      guestEmail: "ananya.iyer@example.com",
      guestPhone: "+91 99001 12345",
      checkIn: iso(pastIn),
      checkOut: iso(pastOut),
      nights: 2,
      guests: 2,
      baseAmount: 2 * 9800,
      cleaningFee: 1200,
      serviceFee: Math.round(2 * 9800 * 0.08),
      extraGuestFee: 0,
      totalAmount: 2 * 9800 + 1200 + Math.round(2 * 9800 * 0.08),
      status: "CONFIRMED",
      specialRequests: null,
    },
  ];

  for (const b of bookings) {
    await db.booking.create({ data: b });
  }

  // Owner hold on the Sunday after next weekend
  const hold = new Date(sun);
  hold.setDate(hold.getDate() + 7);
  await db.blockedDate.upsert({
    where: { date: iso(hold) },
    update: {},
    create: { date: iso(hold), reason: "Owner maintenance" },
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
