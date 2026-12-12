"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Announcement = { id: string; title: string; body: string; audience: string; published_at: string };

export function AnnouncementManager() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/announcements");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load announcements.");
    setItems(data.announcements);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Announcement could not be published.");
      form.reset();
      setNotice(`Announcement published. ${data.notifications_created} in-app notifications created.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  return <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
    <form onSubmit={publish} className="h-fit space-y-4 rounded-2xl border border-white/10 bg-[#111] p-6">
      <h2 className="text-xl font-bold">New announcement</h2>
      <input name="title" required minLength={3} maxLength={180} placeholder="Announcement title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
      <textarea name="body" required minLength={1} maxLength={12000} rows={7} placeholder="Write your announcement..." className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
      <label className="block text-xs text-white/50">Audience<select name="audience" defaultValue="all" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white"><option value="all">Everyone</option><option value="students">Students only</option><option value="instructors">Instructors only</option></select></label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      <button disabled={busy} className="rounded-full bg-[#d6ad55] px-6 py-3 text-xs font-bold text-black disabled:opacity-50">{busy ? "Publishing…" : "Publish announcement"}</button>
    </form>
    <section><h2 className="text-xl font-bold">Recent announcements</h2><div className="mt-4 space-y-3">{items.map(item => <article key={item.id} className="rounded-xl border border-white/10 bg-[#111] p-5"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{item.title}</h3><span className="text-[10px] uppercase text-[#d6ad55]">{item.audience}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/55">{item.body}</p><p className="mt-3 text-[10px] text-white/30">{new Date(item.published_at).toLocaleString("en-NG")}</p></article>)}{!items.length && <p className="rounded-xl border border-white/10 p-5 text-sm text-white/40">No announcements published yet.</p>}</div></section>
  </div>;
}
