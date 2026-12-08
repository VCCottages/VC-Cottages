import { NextRequest, NextResponse } from "next/server";
import { getPresignedUploadUrl, deleteR2Object } from "@/lib/r2";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendPushNotificationToAdmins } from "@/lib/push";
import { v4 as uuidv4 } from "uuid";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
const MAX_BYTES = 10 * 1024 * 1024; // 10MB

// POST /api/upload -> Request a presigned URL to upload directly to Cloudflare R2
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const filename: string = String(body.filename ?? "").trim();
    const contentType: string = String(body.contentType ?? "").trim().toLowerCase();
    const size: number = Number(body.size ?? 0);
    const guestName: string = String(body.guestName ?? "").trim().slice(0, 80);
    const caption: string = String(body.caption ?? "").trim().slice(0, 300);

    if (!contentType || !ALLOWED_TYPES.includes(contentType)) {
      return NextResponse.json(
        { error: "Only image files (JPEG, PNG, WebP, HEIC) are permitted." },
        { status: 400 }
      );
    }

    if (size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Images must be smaller than 10MB." },
        { status: 400 }
      );
    }

    const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
    const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : "jpg";
    const fileKey = `uploads/${new Date().toISOString().slice(0, 10)}/${uuidv4()}.${safeExt}`;

    const { uploadUrl, publicUrl } = await getPresignedUploadUrl({
      fileKey,
      contentType,
    });

    // Optionally record upload metadata in the database
    const record = await db.visitorUpload.create({
      data: {
        fileKey,
        url: publicUrl,
        guestName: guestName || null,
        caption: caption || null,
        size: size || null,
        mimeType: contentType,
        status: "APPROVED",
      },
    });

    sendPushNotificationToAdmins({
      title: "New Guest Photo Uploaded 📸",
      body: `${guestName || "A guest"} added a new photo to the gallery!`,
      url: "/admin#uploads",
      tag: `upload-${record.id}`,
    }).catch(() => {});

    return NextResponse.json({
      uploadUrl,
      publicUrl,
      fileKey,
      id: record.id,
    });
  } catch (error) {
    console.error("Presigned URL generation error:", error);
    return NextResponse.json(
      { error: "Could not initialize image upload. Please try again." },
      { status: 500 }
    );
  }
}

// GET /api/upload -> List visitor uploads (public returns APPROVED; host with ?all=true gets all statuses)
export async function GET(req: NextRequest) {
  try {
    const includeAll = req.nextUrl.searchParams.get("all") === "true" && isHost(req);
    const uploads = await db.visitorUpload.findMany({
      where: includeAll ? undefined : { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ uploads });
  } catch (error) {
    console.error("Fetch uploads error:", error);
    return NextResponse.json({ uploads: [] }, { status: 500 });
  }
}

// PATCH /api/upload -> Host moderates status or edits caption/guestName
export async function PATCH(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { id, status, caption, guestName } = body;

    if (!id) {
      return NextResponse.json({ error: "Upload ID required." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (status !== undefined) {
      if (!["PENDING", "APPROVED", "REJECTED"].includes(String(status))) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      data.status = String(status);
    }
    if (caption !== undefined) data.caption = caption ? String(caption).trim().slice(0, 300) : null;
    if (guestName !== undefined) data.guestName = guestName ? String(guestName).trim().slice(0, 80) : null;

    const updated = await db.visitorUpload.update({
      where: { id: String(id) },
      data,
    });

    return NextResponse.json({ ok: true, upload: updated });
  } catch (error) {
    console.error("Update upload error:", error);
    return NextResponse.json({ error: "Failed to update upload." }, { status: 500 });
  }
}

// DELETE /api/upload -> Host removes a visitor upload
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const { searchParams } = new URL(req.url);
    const id = body.id || searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Upload ID required." }, { status: 400 });
    }

    const item = await db.visitorUpload.findUnique({ where: { id } });
    if (!item) {
      return NextResponse.json({ error: "Upload not found." }, { status: 404 });
    }

    if (item.fileKey) {
      await deleteR2Object({ fileKey: item.fileKey });
    }

    await db.visitorUpload.delete({ where: { id } });

    return NextResponse.json({ ok: true, message: "Photo deleted." });
  } catch (error) {
    console.error("Delete upload error:", error);
    return NextResponse.json({ error: "Failed to delete upload." }, { status: 500 });
  }
}


