"use client";

import { useState, useEffect, useCallback, useRef, useMemo, type ChangeEvent, type FormEvent } from "react";
import {
  ImagePlus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Search,
  Filter,
  UploadCloud,
  Loader2,
  RefreshCw,
  Building2,
  Sparkles,
  Camera,
  Layers,
  AlertTriangle,
  X,
  Eye,
  Info,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface PropertyImageItem {
  id: string;
  propertyId: string;
  url: string;
  fileKey: string;
  caption: string | null;
  category: string;
  roomGroup?: string | null;
  order: number;
  size?: number | null;
  mimeType?: string | null;
  createdAt: string;
}

export interface GuestUploadItem {
  id: string;
  url: string;
  fileKey: string;
  caption: string | null;
  guestName: string | null;
  size?: number | null;
  createdAt: string;
}

interface PropertyMediaManagerProps {
  hostHeaders: () => HeadersInit;
}

const CATEGORIES = [
  "All",
  "Exterior",
  "Living",
  "Bedrooms",
  "Bathrooms",
  "Dining",
  "Views & Outdoor",
  "General",
] as const;

const PROPERTIES = [
  { id: "ALL", label: "All Properties", badge: "All" },
  { id: "ooty-royal-misty", label: "Ooty Royal Misty Retreat", badge: "Royal Misty (5 BHK)" },
  { id: "vc-royal-blossom", label: "VC Royal Blossom Villa", badge: "Royal Blossom (4 BHK)" },
];

export function PropertyMediaManager({ hostHeaders }: PropertyMediaManagerProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeMediaTab, setActiveMediaTab] = useState<"property" | "guest">("property");
  const [propertyImages, setPropertyImages] = useState<PropertyImageItem[]>([]);
  const [guestUploads, setGuestUploads] = useState<GuestUploadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [propertyFilter, setPropertyFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Upload modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [targetProperty, setTargetProperty] = useState("ooty-royal-misty");
  const [targetCategory, setTargetCategory] = useState("Exterior");
  const [targetRoomGroup, setTargetRoomGroup] = useState("");
  const [targetCaption, setTargetCaption] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Deletion state
  const [deleteTarget, setDeleteTarget] = useState<PropertyImageItem | null>(null);
  const [deleteGuestTarget, setDeleteGuestTarget] = useState<GuestUploadItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Full-size image preview modal
  const [previewItem, setPreviewItem] = useState<{ url: string; caption?: string; title?: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch all images
  const loadMedia = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setRefreshing(true);
    try {
      const [propRes, guestRes] = await Promise.all([
        fetch("/api/admin/media", { headers: hostHeaders() }),
        fetch("/api/upload"),
      ]);

      if (propRes.ok) {
        const propData = await propRes.json();
        setPropertyImages(propData.images || []);
      }

      if (guestRes.ok) {
        const guestData = await guestRes.json();
        setGuestUploads(guestData.uploads || []);
      }
    } catch (err) {
      console.error("Error loading media:", err);
      toast({
        title: "Failed to load media",
        description: "Please check your network connection.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hostHeaders, toast]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  // Handle file selection
  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const validFiles: { file: File; previewUrl: string }[] = [];
    for (const f of selected) {
      if (!f.type.startsWith("image/")) {
        toast({
          title: "Invalid file",
          description: `${f.name} is not an image.`,
          variant: "destructive",
        });
        continue;
      }
      if (f.size > 15 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${f.name} exceeds 15MB limit.`,
          variant: "destructive",
        });
        continue;
      }
      validFiles.push({ file: f, previewUrl: URL.createObjectURL(f) });
    }

    setUploadFiles((prev) => [...prev, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeUploadFile = (index: number) => {
    setUploadFiles((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[index].previewUrl);
      copy.splice(index, 1);
      return copy;
    });
  };

  // Submit Upload Form
  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0) {
      toast({
        title: "No images chosen",
        description: "Please pick at least one image to upload.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      uploadFiles.forEach((item) => formData.append("files", item.file));
      formData.append("propertyId", targetProperty);
      formData.append("category", targetCategory);
      if (targetRoomGroup) formData.append("roomGroup", targetRoomGroup);
      if (targetCaption) formData.append("caption", targetCaption);

      const res = await fetch("/api/admin/media/upload", {
        method: "POST",
        headers: hostHeaders(),
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to upload images");
      }

      toast({
        title: "Upload Successful!",
        description: `Added ${uploadFiles.length} property image(s) to ${
          targetProperty === "ooty-royal-misty" ? "Royal Misty" : "Royal Blossom"
        }.`,
      });

      // Cleanup preview URLs
      uploadFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setUploadFiles([]);
      setTargetCaption("");
      setTargetRoomGroup("");
      setIsUploadOpen(false);

      // Refresh list
      loadMedia(true);
    } catch (err: any) {
      console.error("Upload error:", err);
      toast({
        title: "Upload failed",
        description: err.message || "Failed to transfer image to storage.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Delete Property Image
  const confirmDeletePropertyImage = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: {
          ...hostHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: deleteTarget.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to delete image");
      }

      setPropertyImages((prev) => prev.filter((img) => img.id !== deleteTarget.id));
      toast({
        title: "Image removed",
        description: "Property photo has been removed from cloud storage and the website.",
      });
      setDeleteTarget(null);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast({
        title: "Deletion failed",
        description: err.message || "Could not delete image.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Delete Guest Upload
  const confirmDeleteGuestUpload = async () => {
    if (!deleteGuestTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/upload", {
        method: "DELETE",
        headers: {
          ...hostHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: deleteGuestTarget.id }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete visitor upload");
      }

      setGuestUploads((prev) => prev.filter((u) => u.id !== deleteGuestTarget.id));
      toast({
        title: "Guest photo removed",
        description: "Photo removed from gallery storage.",
      });
      setDeleteGuestTarget(null);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast({
        title: "Deletion failed",
        description: err.message || "Could not delete visitor photo.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Copy URL
  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast({
      title: "URL copied to clipboard",
      description: "Direct Cloudflare R2 CDN link ready to paste.",
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered property images
  const filteredPropertyImages = useMemo(() => {
    return propertyImages.filter((img) => {
      // Property filter
      if (propertyFilter !== "ALL" && img.propertyId !== propertyFilter && img.propertyId !== "all") {
        return false;
      }
      // Category filter
      if (categoryFilter !== "All" && img.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCaption = img.caption?.toLowerCase().includes(q);
        const matchesKey = img.fileKey.toLowerCase().includes(q);
        const matchesCat = img.category.toLowerCase().includes(q);
        if (!matchesCaption && !matchesKey && !matchesCat) return false;
      }
      return true;
    });
  }, [propertyImages, propertyFilter, categoryFilter, searchQuery]);

  // Counts
  const mistyCount = propertyImages.filter((i) => i.propertyId === "ooty-royal-misty").length;
  const blossomCount = propertyImages.filter((i) => i.propertyId === "vc-royal-blossom").length;

  return (
    <div className="space-y-6">
      {/* ── Top Header & Stats Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold-deep">
              <ImagePlus className="h-5 w-5" />
            </span>
            <h2 className="font-display text-xl font-bold text-bark sm:text-2xl">
              Property Media &amp; Photos
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Upload new property photos or remove existing ones. Updates instantly reflect in the website photo gallery.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadMedia(false)}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-bark shadow-2xs hover:bg-sand transition"
            title="Refresh media"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-ember-dark transition"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Upload Photos</span>
          </button>
        </div>
      </div>

      {/* ── Quick Stats Metric Cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Total Property Photos</span>
            <Layers className="h-4 w-4 text-cocoa" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-bark">{propertyImages.length}</p>
          <span className="text-[10px] text-muted-foreground">Synced to Cloudflare R2</span>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/50 p-3 shadow-2xs dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Royal Misty (5 BHK)</span>
            <Building2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-950 dark:text-emerald-100">
            {mistyCount}
          </p>
          <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400">360° Hilltop Retreat</span>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-50/50 p-3 shadow-2xs dark:bg-amber-950/20">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Royal Blossom (4 BHK)</span>
            <Sparkles className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-amber-950 dark:text-amber-100">
            {blossomCount}
          </p>
          <span className="text-[10px] text-amber-700/80 dark:text-amber-400">Heritage Garden Villa</span>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Guest Uploads</span>
            <Camera className="h-4 w-4 text-cocoa" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-bark">{guestUploads.length}</p>
          <span className="text-[10px] text-muted-foreground">From website visitors</span>
        </div>
      </div>

      {/* ── Sub-Tabs Navigation (Property Photos vs Guest Photos) ── */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveMediaTab("property")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
              activeMediaTab === "property"
                ? "bg-sand text-bark shadow-2xs font-bold"
                : "text-muted-foreground hover:bg-sand/50 hover:text-bark"
            )}
          >
            <Building2 className="h-4 w-4" />
            <span>Property Photos</span>
            <span className="rounded-full bg-sand/80 px-2 py-0.2 text-[10px] text-cocoa">
              {propertyImages.length}
            </span>
          </button>

          <button
            onClick={() => setActiveMediaTab("guest")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
              activeMediaTab === "guest"
                ? "bg-sand text-bark shadow-2xs font-bold"
                : "text-muted-foreground hover:bg-sand/50 hover:text-bark"
            )}
          >
            <Camera className="h-4 w-4" />
            <span>Guest Gallery Uploads</span>
            {guestUploads.length > 0 && (
              <span className="rounded-full bg-sand/80 px-2 py-0.2 text-[10px] text-cocoa">
                {guestUploads.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── SECTION 1: PROPERTY PHOTOS MANAGER ── */}
      {activeMediaTab === "property" && (
        <div className="space-y-4">
          {/* Controls Bar: Search & Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
            {/* Search */}
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search caption or category…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9 text-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-bark"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Property Pills Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1">Property:</span>
              {PROPERTIES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPropertyFilter(p.id)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition",
                    propertyFilter === p.id
                      ? "bg-gold text-bark shadow-2xs font-semibold"
                      : "bg-sand/60 text-cocoa hover:bg-sand hover:text-bark"
                  )}
                >
                  {p.badge}
                </button>
              ))}
            </div>

            {/* Category Dropdown */}
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-bark shadow-2xs focus:outline-none focus:ring-1 focus:ring-gold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Category: {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Photos Grid */}
          {loading ? (
            <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-border bg-card">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-gold-deep" />
                <span className="text-xs text-muted-foreground">Loading property photos…</span>
              </div>
            </div>
          ) : filteredPropertyImages.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sand text-cocoa">
                <ImagePlus className="h-6 w-6" />
              </span>
              <h3 className="mt-3 font-display text-base font-semibold text-bark">
                {searchQuery || propertyFilter !== "ALL" || categoryFilter !== "All"
                  ? "No matching photos found"
                  : "No property photos uploaded yet"}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {searchQuery || propertyFilter !== "ALL" || categoryFilter !== "All"
                  ? "Try adjusting your search or filters to see more photos."
                  : "Upload photos of Ooty Royal Misty Retreat or VC Royal Blossom Villa. They will appear across the site gallery immediately."}
              </p>
              <button
                onClick={() => setIsUploadOpen(true)}
                className="mt-4 flex items-center gap-2 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-ember-dark transition"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Upload First Photo</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredPropertyImages.map((img) => {
                const isBlossom = img.propertyId === "vc-royal-blossom";
                const propLabel = isBlossom ? "Royal Blossom" : "Royal Misty";

                return (
                  <div
                    key={img.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition hover:shadow-md"
                  >
                    {/* Image Thumbnail with Overlay Actions */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                      <img
                        src={img.url}
                        alt={img.caption || "Property Photo"}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Top Badges */}
                      <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs backdrop-blur-md",
                            isBlossom
                              ? "bg-amber-500/90 text-amber-950"
                              : "bg-emerald-600/90 text-cream"
                          )}
                        >
                          {propLabel}
                        </span>
                        <span className="rounded-full bg-bark/70 px-2 py-0.5 text-[10px] font-medium text-cream backdrop-blur-md">
                          {img.category}
                        </span>
                      </div>

                      {/* Hover Action Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center gap-2 bg-bark/40 opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100">
                        <button
                          onClick={() =>
                            setPreviewItem({
                              url: img.url,
                              caption: img.caption || undefined,
                              title: `${propLabel} — ${img.category}`,
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-bark shadow-md transition hover:scale-110"
                          title="View full resolution"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => copyUrl(img.id, img.url)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-bark shadow-md transition hover:scale-110"
                          title="Copy direct image URL"
                        >
                          {copiedId === img.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(img)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600 text-cream shadow-md transition hover:scale-110 hover:bg-rose-700"
                          title="Remove image"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata & Details Footer */}
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <p className="line-clamp-2 text-xs font-semibold text-bark" title={img.caption || ""}>
                          {img.caption || "Untitled Property Image"}
                        </p>
                        {img.roomGroup && (
                          <p className="mt-0.5 text-[11px] font-medium text-gold-deep">
                            {img.roomGroup}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                        <span>
                          {new Date(img.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        {img.size ? (
                          <span>{(img.size / (1024 * 1024)).toFixed(1)} MB</span>
                        ) : null}
                        <button
                          onClick={() => setDeleteTarget(img)}
                          className="inline-flex items-center gap-1 font-medium text-rose-600 hover:text-rose-700 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 2: GUEST UPLOADS MANAGER ── */}
      {activeMediaTab === "guest" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-sand bg-sand/30 p-3 text-xs text-cocoa">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-gold-deep shrink-0" />
              <span>
                These photos were uploaded by website visitors and guests. You can review them or remove inappropriate photos.
              </span>
            </div>
          </div>

          {guestUploads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sand text-cocoa">
                <Camera className="h-6 w-6" />
              </span>
              <h3 className="mt-3 font-display text-base font-semibold text-bark">
                No guest uploads yet
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                When guests share photos on the gallery page, they will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {guestUploads.map((u) => (
                <div
                  key={u.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                    <img
                      src={u.url}
                      alt={u.caption || "Guest photo"}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-bark/40 opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100">
                      <button
                        onClick={() =>
                          setPreviewItem({
                            url: u.url,
                            caption: u.caption || undefined,
                            title: `Guest Photo — ${u.guestName || "Anonymous"}`,
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-bark shadow-md transition hover:scale-110"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => copyUrl(u.id, u.url)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-bark shadow-md transition hover:scale-110"
                      >
                        {copiedId === u.id ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() => setDeleteGuestTarget(u)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600 text-cream shadow-md transition hover:scale-110 hover:bg-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <p className="font-semibold text-xs text-bark">{u.guestName || "Anonymous Guest"}</p>
                      {u.caption && (
                        <p className="mt-1 text-[11px] text-cocoa italic line-clamp-2">
                          &ldquo;{u.caption}&rdquo;
                        </p>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                      <span>
                        {new Date(u.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <button
                        onClick={() => setDeleteGuestTarget(u)}
                        className="inline-flex items-center gap-1 font-medium text-rose-600 hover:text-rose-700 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL 1: UPLOAD PROPERTY IMAGES ── */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="max-w-lg p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg text-bark">
              <UploadCloud className="h-5 w-5 text-ember" />
              Upload Property Images
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add photos for Ooty Royal Misty Retreat or VC Royal Blossom Villa to the cloud gallery.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
            {/* File Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-6 text-center transition hover:border-gold hover:bg-sand/30",
                uploadFiles.length > 0 && "border-solid border-border bg-sand/10"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                className="hidden"
                onChange={handleFileSelect}
              />

              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sand text-cocoa transition group-hover:bg-gold-soft group-hover:text-gold-deep">
                <ImagePlus className="h-5 w-5" />
              </span>
              <p className="mt-2 text-xs font-semibold text-bark sm:text-sm">
                Click or drag &amp; drop photos here
              </p>
              <p className="text-[11px] text-muted-foreground">
                Multiple files supported · JPEG, PNG, WebP up to 15MB each
              </p>
            </div>

            {/* Selected Files Preview Carousel / Grid */}
            {uploadFiles.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-bark">
                    Selected Images ({uploadFiles.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      uploadFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
                      setUploadFiles([]);
                    }}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    Clear all
                  </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {uploadFiles.map((item, idx) => (
                    <div
                      key={idx}
                      className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-sand/30"
                    >
                      <img
                        src={item.previewUrl}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeUploadFile(idx)}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-bark/80 text-cream opacity-0 transition group-hover:opacity-100 hover:bg-rose-600"
                        title="Remove file"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form Fields: Property & Category */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="propSelect" className="text-xs font-semibold text-cocoa">
                  Target Property
                </Label>
                <select
                  id="propSelect"
                  value={targetProperty}
                  onChange={(e) => setTargetProperty(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-bark shadow-2xs focus:outline-none focus:ring-1 focus:ring-gold"
                >
                  <option value="ooty-royal-misty">Ooty Royal Misty Retreat (5 BHK)</option>
                  <option value="vc-royal-blossom">VC Royal Blossom Villa (4 BHK)</option>
                  <option value="all">Both Properties (General / Grounds)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="catSelect" className="text-xs font-semibold text-cocoa">
                  Category / Album
                </Label>
                <select
                  id="catSelect"
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-bark shadow-2xs focus:outline-none focus:ring-1 focus:ring-gold"
                >
                  <option value="Exterior">Exterior &amp; Facade</option>
                  <option value="Living">Living &amp; Lounge</option>
                  <option value="Bedrooms">Bedrooms</option>
                  <option value="Bathrooms">Bathrooms</option>
                  <option value="Dining">Dining &amp; Kitchen</option>
                  <option value="Views & Outdoor">Views &amp; Outdoor / Garden</option>
                  <option value="General">General / Highlights</option>
                </select>
              </div>
            </div>

            {/* Optional Room Group */}
            <div>
              <Label htmlFor="roomGroup" className="text-xs font-semibold text-cocoa">
                Floor / Room Group <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="roomGroup"
                placeholder="e.g. Ground Floor Bedroom 1, First Floor Terrace Room"
                value={targetRoomGroup}
                onChange={(e) => setTargetRoomGroup(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            {/* Caption */}
            <div>
              <Label htmlFor="caption" className="text-xs font-semibold text-cocoa">
                Photo Caption / Title <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="caption"
                placeholder="e.g. Morning mist over Nilgiris tea hills from private balcony"
                value={targetCaption}
                onChange={(e) => setTargetCaption(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <DialogFooter className="mt-6 flex flex-row items-center justify-end gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                disabled={isUploading}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading || uploadFiles.length === 0}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 px-5 py-2 text-xs font-bold text-white shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading to R2…
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" /> Start Upload ({uploadFiles.length})
                  </>
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 2: CONFIRM DELETE PROPERTY IMAGE ── */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              Remove Property Photo?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              This action will permanently delete this photo from Cloudflare storage and remove it from the website gallery.
            </DialogDescription>
          </DialogHeader>

          {deleteTarget && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-sand/20 p-2.5">
              <img
                src={deleteTarget.url}
                alt="Thumbnail"
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-semibold text-bark truncate">{deleteTarget.caption || "Property Photo"}</p>
                <p className="text-[11px] text-muted-foreground">
                  {deleteTarget.propertyId === "vc-royal-blossom" ? "Royal Blossom" : "Royal Misty"} · {deleteTarget.category}
                </p>
                <p className="text-[10px] text-cocoa truncate">{deleteTarget.fileKey}</p>
              </div>
            </div>
          )}

          <DialogFooter className="mt-6 flex flex-row items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeletePropertyImage}
              disabled={isDeleting}
              className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-700 transition disabled:opacity-50 cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Removing…
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" /> Remove Photo
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 3: CONFIRM DELETE GUEST UPLOAD ── */}
      <Dialog open={!!deleteGuestTarget} onOpenChange={(open) => !open && setDeleteGuestTarget(null)}>
        <DialogContent className="max-w-md p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              Remove Guest Photo?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to remove this visitor photo from the gallery?
            </DialogDescription>
          </DialogHeader>

          {deleteGuestTarget && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-sand/20 p-2.5">
              <img
                src={deleteGuestTarget.url}
                alt="Thumbnail"
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-semibold text-foreground truncate">{deleteGuestTarget.guestName || "Guest"}</p>
                <p className="text-[11px] text-muted-foreground italic truncate">{deleteGuestTarget.caption}</p>
              </div>
            </div>
          )}

          <DialogFooter className="mt-6 flex flex-row items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setDeleteGuestTarget(null)}
              disabled={isDeleting}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteGuestUpload}
              disabled={isDeleting}
              className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-700 transition disabled:opacity-50 cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Removing…
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" /> Remove Photo
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 4: FULL RESOLUTION IMAGE VIEWER ── */}
      <Dialog open={!!previewItem} onOpenChange={(open) => !open && setPreviewItem(null)}>
        <DialogContent className="max-w-3xl overflow-hidden p-0 sm:rounded-3xl border-none bg-bark/95 text-cream backdrop-blur-md">
          {previewItem && (
            <div className="relative flex flex-col">
              <div className="relative max-h-[75vh] w-full overflow-hidden bg-black/40 flex items-center justify-center p-2">
                <img
                  src={previewItem.url}
                  alt={previewItem.caption || "Preview"}
                  className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-bark/90">
                <div>
                  {previewItem.title && (
                    <p className="text-xs font-semibold text-gold">{previewItem.title}</p>
                  )}
                  {previewItem.caption && (
                    <p className="mt-0.5 text-sm text-cream">{previewItem.caption}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={previewItem.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded-xl bg-cream/10 px-3 py-1.5 text-xs font-medium text-cream hover:bg-cream/20 transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open full
                  </a>
                  <button
                    onClick={() => setPreviewItem(null)}
                    className="rounded-xl bg-cream/10 p-1.5 text-cream hover:bg-cream/20 transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
