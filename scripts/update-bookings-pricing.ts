// One-off: align existing bookings with the new rate cards
// (room ₹3,000 ground-floor card; villa extra-guest fee removed, ≤20 members included)
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const bookings = await db.booking.findMany();
  for (const b of bookings) {
    if (b.status !== "CONFIRMED") continue;
    const data: Record<string, unknown> = {};

    if (b.mode === "ROOM") {
      // map every room booking to the Ground Floor rate card (₹3,000/night)
      data.baseAmount = 3000 * b.nights;
      data.roomType = b.roomType ?? "Ground Floor Bedroom";
    } else {
      // villa: extra-guest fee no longer charged (≤20 members, extra beds free)
      data.baseAmount = 25000 * b.nights;
      data.extraGuestFee = 0;
    }

    const newBase =
      b.mode === "ROOM" ? 3000 * b.nights : 25000 * b.nights;
    const newExtra = b.mode === "ROOM" ? b.extraGuestFee : 0;
    const total = newBase + newExtra;
    data.totalAmount = total;
    const paid = b.paymentPlan === "ADVANCE" ? Math.round((total * 25) / 100) : total;
    data.amountPaid = paid;
    data.amountDue = total - paid;

    await db.booking.update({ where: { id: b.id }, data });
    console.log(b.confirmationCode, "→", data);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
