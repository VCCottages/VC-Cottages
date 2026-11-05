import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  console.log("Starting mock data cleanup from database...");

  const [bookings, blockedDates, inquiries, configRequests, visitorUploads] = await Promise.all([
    db.booking.deleteMany({}),
    db.blockedDate.deleteMany({}),
    db.inquiry.deleteMany({}),
    db.configRequest.deleteMany({}),
    db.visitorUpload.deleteMany({}),
  ]);

  console.log("Mock data cleanup complete:");
  console.log(`- Bookings removed: ${bookings.count}`);
  console.log(`- Blocked dates removed: ${blockedDates.count}`);
  console.log(`- Inquiries removed: ${inquiries.count}`);
  console.log(`- Config requests removed: ${configRequests.count}`);
  console.log(`- Visitor uploads removed: ${visitorUploads.count}`);
}

main()
  .catch((e) => {
    console.error("Error clearing mock data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });

