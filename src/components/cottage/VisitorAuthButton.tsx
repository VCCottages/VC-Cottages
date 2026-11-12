"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useToast } from "@/hooks/use-toast";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import GoogleIcon from "./GoogleIcon";
import VisitorBookingsModal from "./VisitorBookingsModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CalendarDays, LogOut, BedDouble, ChevronDown } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function VisitorAuthButton({ compact = false }: { compact?: boolean }) {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const { setView } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  async function handleSignIn() {
    setSigningIn(true);
    try {
      await triggerGoogleSignIn(toast);
    } finally {
      setSigningIn(false);
    }
  }

  if (status === "loading") {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full border border-border bg-sand/40",
          compact ? "h-10 w-10" : "h-10 px-3"
        )}
      >
        <div className="h-4 w-4 animate-pulse rounded-full bg-border" />
      </div>
    );
  }

  if (status === "authenticated" && session?.user) {
    const user = session.user;
    const initials = (user.name || user.email || "G")
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "group flex shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-border bg-background p-1 text-left transition hover:bg-sand focus:outline-none focus:ring-2 focus:ring-gold-deep/30",
                compact ? "h-9 w-9 sm:h-10 sm:w-10 justify-center p-0" : "h-9 sm:h-10 pr-3 pl-1"
              )}
              aria-label="Visitor account menu"
            >
              <Avatar className="h-8 w-8 border border-border">
                {user.image && (
                  <AvatarImage src={user.image} alt={user.name || "User"} />
                )}
                <AvatarFallback className="bg-bark text-xs font-semibold text-cream">
                  {initials}
                </AvatarFallback>
              </Avatar>

              {!compact && (
                <div className="flex items-center gap-1">
                  <span className="max-w-[90px] truncate text-xs font-semibold text-bark sm:max-w-[120px]">
                    {user.name ? user.name.split(" ")[0] : "Visitor"}
                  </span>
                  <ChevronDown className="h-3 w-3 text-muted-foreground transition group-hover:text-bark" />
                </div>
              )}
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-64 rounded-xl border-border bg-card p-1.5 shadow-lg"
          >
            <DropdownMenuLabel className="p-2 font-normal">
              <div className="flex items-center gap-2.5">
                <Avatar className="h-9 w-9 border border-border">
                  {user.image && (
                    <AvatarImage src={user.image} alt={user.name || "User"} />
                  )}
                  <AvatarFallback className="bg-bark text-xs font-semibold text-cream">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col space-y-0.5 overflow-hidden">
                  <p className="truncate text-sm font-semibold text-bark">
                    {user.name || "Visitor"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                  <span className="inline-flex w-fit items-center gap-1 rounded bg-sand/80 px-1.5 py-0.2 text-[10px] font-medium text-cocoa">
                    <GoogleIcon className="h-2.5 w-2.5" />
                    Google Account
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => setModalOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-bark hover:bg-sand"
            >
              <CalendarDays className="h-4 w-4 text-ember" />
              <span>My Reservations</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => setView("booking")}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-bark hover:bg-sand"
            >
              <BedDouble className="h-4 w-4 text-gold-deep" />
              <span>Book a Stay</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => signOut()}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <VisitorBookingsModal
          open={modalOpen}
          onOpenChange={setModalOpen}
        />
      </>
    );
  }

  // Unauthenticated visitor
  if (compact) {
    return (
      <button
        onClick={handleSignIn}
        disabled={signingIn}
        aria-label="Sign in with Google (Optional)"
        title="Sign in with Google (Optional)"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-cocoa transition hover:bg-sand hover:text-bark active:scale-95 disabled:opacity-50 sm:h-10 sm:w-10"
      >
        <GoogleIcon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <button
      onClick={handleSignIn}
      disabled={signingIn}
      title="Sign in with Google (Optional)"
      aria-label="Sign in with Google"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-bark shadow-2xs transition hover:bg-sand hover:text-bark active:scale-95 disabled:opacity-50",
        compact ? "h-9 w-9 p-0" : "h-9 sm:h-10 gap-2 px-3 sm:px-3.5 text-xs font-semibold whitespace-nowrap"
      )}
    >
      <GoogleIcon className="h-4 w-4 shrink-0" />
      {!compact && <span className="whitespace-nowrap">Sign in</span>}
    </button>
  );
}

