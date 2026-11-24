"use client";

import AdminView from "@/components/cottage/views/AdminView";

export default function AdminPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen w-full max-w-full flex flex-col bg-background text-foreground antialiased selection:bg-ember selection:text-white focus:outline-none">
      <AdminView />
    </main>
  );
}
