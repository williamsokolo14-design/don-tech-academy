"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button onClick={signOut} disabled={busy} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 hover:border-[#d6ad55] hover:text-[#d6ad55] disabled:opacity-50">
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
