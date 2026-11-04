import { signIn } from "next-auth/react";

export async function triggerGoogleSignIn(toast?: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void) {
  try {
    const res = await fetch("/api/auth/status");
    if (res.ok) {
      const data = await res.json();
      if (!data.googleConfigured) {
        if (toast) {
          toast({
            title: "Google Sign-In Setup Required",
            description:
              "Google OAuth credentials (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) need to be configured in .env to sign in with Google.",
            variant: "destructive",
          });
        }
        return false;
      }
    }
  } catch {
    // Proceed to standard next-auth redirect
  }

  await signIn("google");
  return true;
}

