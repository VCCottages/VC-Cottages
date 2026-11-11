import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { getPresignedUploadUrl, uploadFileToR2 } from "@/lib/r2";
import { v4 as uuidv4 } from "uuid";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
const MAX_BYTES = 15 * 1024 * 1024; // 15MB limit for host property images

export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const contentType = req.headers.get("content-type") || "";

    // ── Flow 1: Multipart form data (direct file upload to server -> R2) ──
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const files = formData.getAll("files") as File[];
      const singleFile = formData.get("file") as File | null;
      const allFiles = files.length > 0 ? files : singleFile ? [singleFile] : [];

      if (allFiles.length === 0) {
        return NextResponse.json(
          { ok: false, error: "No image file provided." },
          { status: 400 }
        );
      }

      const propertyId = String(formData.get("propertyId") || "ooty-royal-misty").trim();
      const category = String(formData.get("category") || "Exterior").trim();
      const roomGroup = formData.get("roomGroup") ? String(formData.get("roomGroup")).trim() : null;
      const caption = formData.get("caption") ? String(formData.get("caption")).trim() : null;

      const createdImages: any[] = [];

      for (const file of allFiles) {
        if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
          return NextResponse.json(
            { ok: false, error: `Invalid image type (${file.type}). Allowed: JPEG, PNG, WebP, HEIC.` },
            { status: 400 }
          );
        }

        if (file.size > MAX_BYTES) {
          return NextResponse.json(
            { ok: false, error: `File "${file.name}" exceeds the 15MB limit.` },
            { status: 400 }
          );
        }

        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : "jpg";
        const fileKey = `properties/${propertyId}/${Date.now()}-${uuidv4().slice(0, 8)}.${safeExt}`;

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Upload to Cloudflare R2
        const { publicUrl } = await uploadFileToR2({
          fileKey,
          buffer,
          contentType: file.type || "image/jpeg",
        });

        // Save to database
        const record = await db.propertyImage.create({
          data: {
            propertyId,
            category,
            roomGroup,
            caption: caption || file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
            url: publicUrl,
            fileKey,
            size: file.size,
            mimeType: file.type,
          },
        });

        createdImages.push(record);
      }

      return NextResponse.json({
        ok: true,
        images: createdImages,
        message: `Successfully uploaded ${createdImages.length} property image(s)`,
      });
    }

    // ── Flow 2: JSON presigned URL request ──
    const body = await req.json();
    const filename: string = String(body.filename ?? "").trim();
    const mime: string = String(body.contentType ?? "").trim().toLowerCase();
    const size: number = Number(body.size ?? 0);
    const propertyId: string = String(body.propertyId ?? "ooty-royal-misty").trim();
    const category: string = String(body.category ?? "Exterior").trim();
    const roomGroup: string | null = body.roomGroup ? String(body.roomGroup).trim() : null;
    const caption: string | null = body.caption ? String(body.caption).trim() : null;

    if (!mime || !ALLOWED_TYPES.includes(mime)) {
      return NextResponse.json(
        { ok: false, error: "Only image files (JPEG, PNG, WebP, HEIC) are permitted." },
        { status: 400 }
      );
    }

    if (size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Images must be smaller than 15MB." },
        { status: 400 }
      );
    }

    const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
    const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : "jpg";
    const fileKey = `properties/${propertyId}/${Date.now()}-${uuidv4().slice(0, 8)}.${safeExt}`;

    const { uploadUrl, publicUrl } = await getPresignedUploadUrl({
      fileKey,
      contentType: mime,
    });

    const record = await db.propertyImage.create({
      data: {
        propertyId,
        category,
        roomGroup,
        caption: caption || filename.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
        url: publicUrl,
        fileKey,
        size: size || null,
        mimeType: mime,
      },
    });

    return NextResponse.json({
      ok: true,
      uploadUrl,
      publicUrl,
      fileKey,
      image: record,
    });
  } catch (error: any) {
    console.error("Property image upload error:", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Failed to upload property image" },
      { status: 500 }
    );
  }
}
