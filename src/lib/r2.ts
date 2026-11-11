import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const accountId =
  process.env.R2_ACCOUNT_ID || "6f9ab69e6f4de1bab5ee491f13311554";
export const R2_BUCKET =
  process.env.R2_BUCKET_NAME || "vc-cottages-uploads";
export const R2_PUBLIC_URL =
  process.env.NEXT_PUBLIC_R2_URL ||
  "https://pub-a7eeb50996b44e1a999dcc3e172937cf.r2.dev";

export const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
  },
});

export async function getPresignedUploadUrl({
  fileKey,
  contentType,
}: {
  fileKey: string;
  contentType: string;
}) {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: fileKey,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
  const publicUrl = `${R2_PUBLIC_URL.replace(/\/$/, "")}/${fileKey}`;

  return { uploadUrl, publicUrl, fileKey };
}

export async function uploadFileToR2({
  fileKey,
  buffer,
  contentType,
}: {
  fileKey: string;
  buffer: Buffer | Uint8Array;
  contentType: string;
}) {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: fileKey,
    Body: buffer,
    ContentType: contentType,
  });

  await r2.send(command);
  const publicUrl = `${R2_PUBLIC_URL.replace(/\/$/, "")}/${fileKey}`;
  return { publicUrl, fileKey };
}

export async function deleteR2Object({ fileKey }: { fileKey: string }): Promise<boolean> {
  if (!fileKey) return false;
  try {
    const command = new DeleteObjectCommand({
      Bucket: R2_BUCKET,
      Key: fileKey,
    });
    await r2.send(command);
    return true;
  } catch (err) {
    console.error("Failed to delete object from Cloudflare R2:", err);
    return false;
  }
}


