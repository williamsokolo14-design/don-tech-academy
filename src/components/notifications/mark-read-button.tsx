"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function markRead() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notificationId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not mark notification as read.");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  return <div className="mt-3"><button type="button" onClick={markRead} disabled={busy} className="text-xs text-[#d6ad55] disabled:opacity-50">{busy ? "Saving…" : "Mark as read"}</button>{error && <p role="alert" className="mt-1 text-xs text-red-300">{error}</p>}</div>;
}
