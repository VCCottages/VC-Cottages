"use client";

import { useState, useEffect, useCallback, useRef, useMemo, type ChangeEvent, type FormEvent, type DragEvent } from "react";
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
  Edit3,
  Star,
  CheckCircle2,
  Ban,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { PropertyId } from "@/lib/cottage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
  isFeatured?: boolean;
  createdAt: string;
}

export interface GuestUploadItem {
  id: string;
  url: string;
  fileKey: string;
  caption: string | null;
  guestName: string | null;
  size?: number | null;
  status?: string;
  createdAt: string;
}

interface PropertyMediaManagerProps {
  hostHeaders: () => HeadersInit;
  globalProperty?: "ALL" | PropertyId;
  initialSubTab?: "property" | "guest";
  onMediaChanged?: () => void;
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
  { id: "ooty-royal-misty", label: "VC Royal Misty Retreat", badge: "Royal Misty" },
  { id: "vc-royal-blossom", label: "VC Royal Blossom Villa", badge: "Royal Blossom" },
];

export function PropertyMediaManager({
  hostHeaders,
  globalProperty = "ALL",
  initialSubTab = "property",
  onMediaChanged,
}: PropertyMediaManagerProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeMediaTab, setActiveMediaTab] = useState<"property" | "guest">(initialSubTab);
  useEffect(() => {
    setActiveMediaTab(initialSubTab);
  }, [initialSubTab]);

  const [propertyImages, setPropertyImages] = useState<PropertyImageItem[]>([]);
  const [guestUploads, setGuestUploads] = useState<GuestUploadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [propertyFilter, setPropertyFilter] = useState<string>(globalProperty);
  useEffect(() => {
    setPropertyFilter(globalProperty);
  }, [globalProperty]);

  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Upload modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [targetProperty, setTargetProperty] = useState<string>(
    globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty
  );
  const [targetCategory, setTargetCategory] = useState("Exterior");
  const [targetRoomGroup, setTargetRoomGroup] = useState("");
  const [targetCaption, setTargetCaption] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Edit metadata modal state
  const [editTarget, setEditTarget] = useState<PropertyImageItem | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editCategory, setEditCategory] = useState("Exterior");
  const [editProperty, setEditProperty] = useState("ooty-royal-misty");
  const [editRoomGroup, setEditRoomGroup] = useState("");
  const [editOrder, setEditOrder] = useState("0");
  const [editFeatured, setEditFeatured] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Deletion & preview
  const [deleteTarget, setDeleteTarget] = useState<PropertyImageItem | null>(null);
  const [deleteGuestTarget, setDeleteGuestTarget] = useState<GuestUploadItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewItem, setPreviewItem] = useState<{ url: string; caption?: string; title?: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadMedia = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setRefreshing(true);
    try {
      const [propRes, guestRes] = await Promise.all([
        fetch("/api/admin/media", { headers: hostHeaders() }),
        fetch("/api/upload?all=true", { headers: hostHeaders() }),
      ]);
      if (propRes.ok) {
        const propData = await propRes.json();
        setPropertyImages(propData.images || []);
      }
      if (guestRes.ok) {
        const guestData = await guestRes.json();
        setGuestUploads(guestData.uploads || []);
      }
    } catch {
      toast({ title: "Failed to load media", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hostHeaders, toast]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const appendSelectedFiles = (filesList: File[]) => {
    const validFiles: { file: File; previewUrl: string }[] = [];
    for (const f of filesList) {
      if (!f.type.startsWith("image/")) {
        toast({ title: "Invalid file", description: `${f.name} is not an image.`, variant: "destructive" });
        continue;
      }
      if (f.size > 15 * 1024 * 1024) {
        toast({ title: "File too large", description: `${f.name} exceeds 15MB.`, variant: "destructive" });
        continue;
      }
      validFiles.push({ file: f, previewUrl: URL.createObjectURL(f) });
    }
    setUploadFiles((prev) => [...prev, ...validFiles]);
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length > 0) appendSelectedFiles(selected);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length > 0) appendSelectedFiles(dropped);
  };

  const removeUploadFile = (index: number) => {
    setUploadFiles((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[index].previewUrl);
      copy.splice(index, 1);
      return copy;
    });
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      uploadFiles.forEach((item) => formData.append("files", item.file));
      formData.append("propertyId", targetProperty);
      formData.append("category", targetCategory);
      if (targetRoomGroup) formData.append("roomGroup", targetRoomGroup);
      if (targetCaption) formData.append("caption", targetCaption);

      const res = await fetch("/api/admin/media/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Upload failed");

      toast({ title: "Upload Successful", description: `Added ${uploadFiles.length} image(s) to R2.` });
      uploadFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setUploadFiles([]);
      setTargetCaption("");
      setTargetRoomGroup("");
      setIsUploadOpen(false);
      loadMedia(true);
      onMediaChanged?.();
    } catch (err: unknown) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const openEditModal = (img: PropertyImageItem) => {
    setEditTarget(img);
    setEditCaption(img.caption || "");
    setEditCategory(img.category);
    setEditProperty(img.propertyId);
    setEditRoomGroup(img.roomGroup || "");
    setEditOrder(String(img.order ?? 0));
    setEditFeatured(Boolean(img.isFeatured));
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({
          id: editTarget.id,
          caption: editCaption,
          category: editCategory,
          propertyId: editProperty,
          roomGroup: editRoomGroup || null,
          order: Number(editOrder) || 0,
          isFeatured: editFeatured,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setPropertyImages((prev) => prev.map((img) => (img.id === editTarget.id ? data.image : img)));
        toast({ title: "Photo details updated" });
        setEditTarget(null);
      } else {
        toast({ title: "Update failed", description: data.error, variant: "destructive" });
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleFeatured = async (img: PropertyImageItem) => {
    const res = await fetch("/api/admin/media", {
      method: "PATCH",
      headers: hostHeaders(),
      body: JSON.stringify({ id: img.id, isFeatured: !img.isFeatured }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setPropertyImages((prev) => prev.map((i) => (i.id === img.id ? data.image : i)));
      toast({ title: !img.isFeatured ? "Marked as Featured" : "Removed Featured badge" });
    }
  };

  const moderateGuestUpload = async (u: GuestUploadItem, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/upload", {
      method: "PATCH",
      headers: hostHeaders(),
      body: JSON.stringify({ id: u.id, status }),
    });
    if (res.ok) {
      setGuestUploads((prev) => prev.map((item) => (item.id === u.id ? { ...item, status } : item)));
      toast({ title: status === "APPROVED" ? "Guest photo approved" : "Guest photo hidden" });
      onMediaChanged?.();
    }
  };

  const confirmDeletePropertyImage = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: hostHeaders(),
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Delete failed");
      setPropertyImages((prev) => prev.filter((img) => img.id !== deleteTarget.id));
      toast({ title: "Property photo deleted" });
      setDeleteTarget(null);
      onMediaChanged?.();
    } catch (err: unknown) {
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDeleteGuestUpload = async () => {
    if (!deleteGuestTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/upload", {
        method: "DELETE",
        headers: hostHeaders(),
        body: JSON.stringify({ id: deleteGuestTarget.id }),
      });
      if (!res.ok) throw new Error("Failed to delete visitor photo");
      setGuestUploads((prev) => prev.filter((u) => u.id !== deleteGuestTarget.id));
      toast({ title: "Guest photo deleted" });
      setDeleteGuestTarget(null);
      onMediaChanged?.();
    } catch (err: unknown) {
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast({ title: "CDN URL copied" });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredPropertyImages = useMemo(() => {
    return propertyImages.filter((img) => {
      if (propertyFilter !== "ALL" && img.propertyId !== propertyFilter && img.propertyId !== "all") {
        return false;
      }
      if (categoryFilter !== "All" && img.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (img.caption?.toLowerCase().includes(q) ?? false) ||
          img.fileKey.toLowerCase().includes(q) ||
          img.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [propertyImages, propertyFilter, categoryFilter, searchQuery]);

  const mistyCount = propertyImages.filter((i) => i.propertyId === "ooty-royal-misty").length;
  const blossomCount = propertyImages.filter((i) => i.propertyId === "vc-royal-blossom").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold">
              <ImagePlus className="h-5 w-5" />
            </span>
            <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
              Media Library &amp; Guest Uploads
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Upload, reorder, feature, or moderate R2 property &amp; visitor gallery photos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadMedia(false)}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-sand transition"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetProperty(globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty);
              setIsUploadOpen(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-ember-dark transition"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Upload Photos</span>
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
        <div className="rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Property Photos</span>
            <Layers className="h-4 w-4" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{propertyImages.length}</p>
          <span className="text-[10px] text-muted-foreground">Cloudflare R2 CDN</span>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Royal Misty</span>
            <Building2 className="h-4 w-4" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{mistyCount}</p>
          <span className="text-[10px] text-muted-foreground">5-BHK Retreat</span>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-300">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Royal Blossom</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{blossomCount}</p>
          <span className="text-[10px] text-muted-foreground">4-BHK Villa</span>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Guest Moments</span>
            <Camera className="h-4 w-4" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{guestUploads.length}</p>
          <span className="text-[10px] text-muted-foreground">Visitor Uploads</span>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveMediaTab("property")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
            activeMediaTab === "property"
              ? "bg-sand text-foreground shadow-2xs font-bold"
              : "text-muted-foreground hover:bg-sand/50"
          )}
        >
          <Building2 className="h-4 w-4" />
          <span>Property Photos ({propertyImages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMediaTab("guest")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
            activeMediaTab === "guest"
              ? "bg-sand text-foreground shadow-2xs font-bold"
              : "text-muted-foreground hover:bg-sand/50"
          )}
        >
          <Camera className="h-4 w-4" />
          <span>Guest Moments ({guestUploads.length})</span>
        </button>
      </div>

      {/* TAB 1: PROPERTY PHOTOS */}
      {activeMediaTab === "property" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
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
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PROPERTIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPropertyFilter(p.id)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition",
                    propertyFilter === p.id
                      ? "bg-gold text-bark shadow-2xs font-semibold"
                      : "bg-sand/60 text-muted-foreground hover:bg-sand hover:text-foreground"
                  )}
                >
                  {p.badge}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs font-medium"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Category: {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-border bg-card">
              <Loader2 className="h-6 w-6 animate-spin text-gold" />
            </div>
          ) : filteredPropertyImages.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
              <ImagePlus className="h-8 w-8 text-muted-foreground" />
              <h3 className="mt-3 font-display text-base font-semibold text-foreground">No matching photos</h3>
              <button
                type="button"
                onClick={() => setIsUploadOpen(true)}
                className="mt-4 flex items-center gap-2 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                <UploadCloud className="h-4 w-4" /> Upload Photos
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredPropertyImages.map((img) => {
                const isBlossom = img.propertyId === "vc-royal-blossom";
                const propLabel = img.propertyId === "all" ? "Both Villas" : isBlossom ? "Royal Blossom" : "Royal Misty";

                return (
                  <div
                    key={img.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                      <img
                        src={img.url}
                        alt={img.caption || "Property Photo"}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />

                      <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs backdrop-blur-md",
                            isBlossom ? "bg-amber-500/90 text-amber-950" : "bg-emerald-600/90 text-white"
                          )}
                        >
                          {propLabel}
                        </span>
                        <span className="rounded-full bg-bark/75 px-2 py-0.5 text-[10px] font-medium text-cream backdrop-blur-md">
                          {img.category}
                        </span>
                        {img.isFeatured && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-bark">
                            <Star className="h-2.5 w-2.5 fill-current" /> Featured
                          </span>
                        )}
                      </div>

                      <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-bark/45 opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              url: img.url,
                              caption: img.caption || undefined,
                              title: `${propLabel} — ${img.category}`,
                            })
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-md hover:scale-110 transition"
                          title="Preview"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(img)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-md hover:scale-110 transition"
                          title="Edit caption, category & order"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFeatured(img)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-gold shadow-md hover:scale-110 transition"
                          title="Toggle featured"
                        >
                          <Star className={cn("h-4 w-4", img.isFeatured && "fill-current")} />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyUrl(img.id, img.url)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-md hover:scale-110 transition"
                          title="Copy CDN URL"
                        >
                          {copiedId === img.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(img)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white shadow-md hover:scale-110 transition"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <p className="line-clamp-2 text-xs font-semibold text-foreground" title={img.caption || ""}>
                          {img.caption || "Untitled Photo"}
                        </p>
                        {img.roomGroup && (
                          <p className="mt-0.5 text-[11px] font-medium text-gold">{img.roomGroup}</p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground tabular-nums">
                        <span>Order #{img.order}</span>
                        {img.size ? <span>{(img.size / (1024 * 1024)).toFixed(1)} MB</span> : null}
                        <button
                          type="button"
                          onClick={() => openEditModal(img)}
                          className="font-semibold text-foreground hover:underline"
                        >
                          Edit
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

      {/* TAB 2: GUEST GALLERY UPLOADS (with Moderation!) */}
      {activeMediaTab === "guest" && (
        <div className="space-y-4">
          {guestUploads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
              <Camera className="h-8 w-8 text-muted-foreground" />
              <h3 className="mt-3 font-display text-base font-semibold text-foreground">No guest uploads yet</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Photos uploaded by visitors on the gallery page appear here for moderation.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {guestUploads.map((u) => {
                const isRejected = u.status === "REJECTED";
                return (
                  <div
                    key={u.id}
                    className={cn(
                      "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition hover:shadow-md",
                      isRejected && "opacity-60"
                    )}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                      <img src={u.url} alt={u.caption || "Guest photo"} className="h-full w-full object-cover" loading="lazy" />
                      <div className="absolute left-2.5 top-2.5">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            isRejected
                              ? "bg-rose-600 text-white"
                              : "bg-emerald-600/90 text-white"
                          )}
                        >
                          {u.status || "APPROVED"}
                        </span>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center gap-2 bg-bark/45 opacity-0 backdrop-blur-[2px] transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              url: u.url,
                              caption: u.caption || undefined,
                              title: `Guest Photo — ${u.guestName || "Anonymous"}`,
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground shadow-md"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGuestTarget(u)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600 text-white shadow-md"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <p className="font-semibold text-xs text-foreground">{u.guestName || "Anonymous Guest"}</p>
                        {u.caption && <p className="mt-1 text-[11px] text-muted-foreground italic line-clamp-2">&ldquo;{u.caption}&rdquo;</p>}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[10px]">
                        <button
                          type="button"
                          onClick={() => moderateGuestUpload(u, isRejected ? "APPROVED" : "REJECTED")}
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold hover:underline",
                            isRejected ? "text-emerald-600" : "text-amber-600"
                          )}
                        >
                          {isRejected ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Approve
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" /> Hide
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGuestTarget(u)}
                          className="inline-flex items-center gap-1 font-medium text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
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

      {/* MODAL: UPLOAD (with real Drag & Drop!) */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="max-w-lg p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg">
              <UploadCloud className="h-5 w-5 text-ember" /> Upload Property Images
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Drag &amp; drop or pick multiple photos to publish to the gallery.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="mt-3 space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition",
                isDragging ? "border-emerald-500 bg-emerald-500/10" : "border-border hover:border-gold hover:bg-sand/30"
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
              <ImagePlus className="h-6 w-6 text-muted-foreground group-hover:text-gold transition" />
              <p className="mt-2 text-xs font-semibold text-foreground sm:text-sm">
                {isDragging ? "Drop images to add them!" : "Click or drag & drop photos here"}
              </p>
              <p className="text-[11px] text-muted-foreground">JPEG, PNG, WebP up to 15MB each</p>
            </div>

            {uploadFiles.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {uploadFiles.map((item, idx) => (
                  <div key={idx} className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border">
                    <img src={item.previewUrl} alt="Preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeUploadFile(idx)}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-bark/80 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Target Property</Label>
                <select value={targetProperty} onChange={(e) => setTargetProperty(e.target.value)} className="mt-1 w-full h-9 rounded-xl border border-border bg-card px-3 text-xs">
                  <option value="ooty-royal-misty">VC Royal Misty Retreat</option>
                  <option value="vc-royal-blossom">VC Royal Blossom Villa</option>
                  <option value="all">Both Properties</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <select value={targetCategory} onChange={(e) => setTargetCategory(e.target.value)} className="mt-1 w-full h-9 rounded-xl border border-border bg-card px-3 text-xs">
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Room Group (optional)</Label>
              <Input value={targetRoomGroup} onChange={(e) => setTargetRoomGroup(e.target.value)} placeholder="e.g. Ground Floor Rooms" className="mt-1 text-xs" />
            </div>

            <div>
              <Label className="text-xs">Caption (optional)</Label>
              <Input value={targetCaption} onChange={(e) => setTargetCaption(e.target.value)} placeholder="e.g. Mist rolling over tea hills" className="mt-1 text-xs" />
            </div>

            <DialogFooter className="border-t border-border pt-3 gap-2">
              <button type="button" onClick={() => setIsUploadOpen(false)} disabled={isUploading} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={isUploading || uploadFiles.length === 0} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-50">
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload ({uploadFiles.length})
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: EDIT PHOTO METADATA */}
      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">Edit Photo Details</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update caption, album category, display order, or featured status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs pt-2">
            <div>
              <Label className="text-xs">Caption</Label>
              <Input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="mt-1 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Property</Label>
                <select value={editProperty} onChange={(e) => setEditProperty(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-border bg-card px-2.5 text-xs">
                  <option value="ooty-royal-misty">Royal Misty</option>
                  <option value="vc-royal-blossom">Royal Blossom</option>
                  <option value="all">Both Villas</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-border bg-card px-2.5 text-xs">
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Room Group</Label>
                <Input value={editRoomGroup} onChange={(e) => setEditRoomGroup(e.target.value)} className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Display Order</Label>
                <Input type="number" value={editOrder} onChange={(e) => setEditOrder(e.target.value)} className="mt-1 text-xs" />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input type="checkbox" checked={editFeatured} onChange={(e) => setEditFeatured(e.target.checked)} className="rounded border-border" />
              <span className="font-semibold text-foreground">Mark as Featured Hero Image</span>
            </label>
            <DialogFooter className="pt-3 border-t border-border gap-2">
              <button type="button" onClick={() => setEditTarget(null)} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white">
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE MODALS */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg text-rose-600">
              <AlertTriangle className="h-5 w-5" /> Remove Property Photo?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Permanently deletes this photo from Cloudflare R2 and the website gallery.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <button type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="button" onClick={confirmDeletePropertyImage} disabled={isDeleting} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white">
              {isDeleting ? "Removing..." : "Remove Photo"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteGuestTarget} onOpenChange={(open) => !open && setDeleteGuestTarget(null)}>
        <DialogContent className="max-w-md p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg text-rose-600">
              <AlertTriangle className="h-5 w-5" /> Remove Guest Photo?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Permanently remove this visitor upload from R2 storage?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <button type="button" onClick={() => setDeleteGuestTarget(null)} disabled={isDeleting} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="button" onClick={confirmDeleteGuestUpload} disabled={isDeleting} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white">
              {isDeleting ? "Removing..." : "Remove Photo"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FULL IMAGE VIEWER */}
      <Dialog open={!!previewItem} onOpenChange={(open) => !open && setPreviewItem(null)}>
        <DialogContent className="max-w-3xl overflow-hidden p-0 sm:rounded-3xl border-none bg-bark/95 text-cream">
          {previewItem && (
            <div className="flex flex-col">
              <div className="max-h-[75vh] w-full bg-black/40 flex items-center justify-center p-2">
                <img src={previewItem.url} alt={previewItem.caption || "Preview"} className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain" />
              </div>
              <div className="flex items-center justify-between p-4 bg-bark/90">
                <div>
                  {previewItem.title && <p className="text-xs font-semibold text-gold">{previewItem.title}</p>}
                  {previewItem.caption && <p className="mt-0.5 text-sm text-cream">{previewItem.caption}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <a href={previewItem.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-xl bg-cream/10 px-3 py-1.5 text-xs font-medium text-cream">
                    <ExternalLink className="h-3.5 w-3.5" /> Open full
                  </a>
                  <button type="button" onClick={() => setPreviewItem(null)} className="rounded-xl bg-cream/10 p-1.5 text-cream">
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
