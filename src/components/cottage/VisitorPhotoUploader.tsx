"use client";

import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from "react";
import { Camera, UploadCloud, CheckCircle2, AlertCircle, Loader2, ImagePlus } from "lucide-react";
import { useSession } from "next-auth/react";
import GoogleIcon from "./GoogleIcon";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function VisitorPhotoUploader({ onUploaded }: { onUploaded?: (url: string) => void }) {
  const { toast } = useToast();
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Auto-fill visitor name if signed in
  useEffect(() => {
    if (session?.user?.name && !guestName) {
      setGuestName(session.user.name);
    }
  }, [session, guestName]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPEG, PNG, WebP).",
        variant: "destructive",
      });
      return;
    }

    if (selected.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Photos must be under 10MB.",
        variant: "destructive",
      });
      return;
    }

    setFile(selected);
    const objectUrl = URL.createObjectURL(selected);
    setPreview(objectUrl);
    setSuccess(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    try {
      // 1. Get presigned upload URL from our API
      const presignRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          size: file.size,
          guestName: guestName.trim(),
          caption: caption.trim(),
        }),
      });

      if (!presignRes.ok) {
        const err = await presignRes.json().catch(() => ({}));
        throw new Error(err.error || "Failed to initialize upload");
      }

      const { uploadUrl, publicUrl } = await presignRes.json();

      // 2. Upload file directly to Cloudflare R2
      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to transfer image to Cloudflare storage");
      }

      setSuccess(true);
      toast({
        title: "Photo uploaded!",
        description: "Your photo has been uploaded to the guest gallery.",
      });

      if (onUploaded) onUploaded(publicUrl);

      // Reset form
      setFile(null);
      setPreview(null);
      setGuestName("");
      setCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      console.error("Upload error:", err);
      toast({
        title: "Upload failed",
        description: err.message || "Please check your network and try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
          <Camera className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-display text-xl font-semibold text-bark">
            Share your cottage memories
          </h3>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Stayed with us? Upload your favourite misty morning or bonfire photo!
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {/* Dropzone / File Picker */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-6 text-center transition hover:border-gold/70 hover:bg-sand/30",
            preview && "border-solid border-border bg-sand/20"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            className="hidden"
            onChange={handleFileChange}
          />

          {preview ? (
            <div className="flex flex-col items-center gap-3">
              <img
                src={preview}
                alt="Selected preview"
                className="max-h-48 rounded-lg object-contain shadow-sm"
              />
              <span className="text-xs font-medium text-cocoa group-hover:underline">
                Tap to choose a different photo ({file?.name})
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-cocoa transition group-hover:bg-gold-soft group-hover:text-gold-deep">
                <ImagePlus className="h-6 w-6" />
              </span>
              <p className="text-sm font-medium text-bark">
                Click or tap to choose a photo
              </p>
              <p className="text-xs text-muted-foreground">
                JPEG, PNG or WebP up to 10MB
              </p>
            </div>
          )}
        </div>

        {file && (
          <div className="space-y-3 pt-2">
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="guestName" className="text-xs font-semibold text-cocoa">
                  Your Name
                </Label>
                {session?.user ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <GoogleIcon className="h-2.5 w-2.5" />
                    Posting as {session.user.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => triggerGoogleSignIn(toast)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-bark hover:underline"
                  >
                    <GoogleIcon className="h-2.5 w-2.5" />
                    Sign in with Google (optional)
                  </button>
                )}
              </div>
              <Input
                id="guestName"
                placeholder="e.g. Ramesh & Family"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="caption" className="text-xs font-semibold text-cocoa">
                Photo Caption (optional)
              </Label>
              <Input
                id="caption"
                placeholder="e.g. Mist over the tea plantation at 6 AM"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="mt-1"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Uploading to gallery…
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" /> Upload Photo
                </>
              )}
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-pine-soft p-3 text-xs font-medium text-pine">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Thank you! Your photo has been uploaded directly to our cloud storage.
          </div>
        )}
      </form>
    </div>
  );
}
