"use client";

import { useCallback, useEffect, useState } from "react";

type User = { id: string; email: string; full_name: string; role: "super_admin" | "instructor" | "student"; is_active: boolean; created_at: string };

export function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/users");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load users.");
    setUsers(data.users);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function updateUser(user: User, changes: { role?: "student" | "instructor"; isActive?: boolean }) {
    setBusyId(user.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: user.id, ...changes })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update user.");
      setUsers(current => current.map(item => item.id === user.id ? data.user : item));
      setNotice(`Updated access for ${user.full_name || user.email}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
      await load().catch(() => undefined);
    } finally { setBusyId(""); }
  }

  return <section className="mt-8">
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <div className="space-y-3">
      {users.map(user => <article key={user.id} className="grid gap-4 rounded-2xl border border-white/10 bg-[#111] p-5 md:grid-cols-[1fr_auto_auto] md:items-center">
        <div className="min-w-0"><h2 className="font-semibold">{user.full_name || "Unnamed user"}</h2><p className="mt-1 break-all text-xs text-white/45">{user.email}</p><p className="mt-2 text-[11px] text-white/30">Joined {new Date(user.created_at).toLocaleDateString()}</p></div>
        <div className="flex flex-col gap-1"><label htmlFor={`role-${user.id}`} className="text-[10px] uppercase tracking-wider text-white/35">Role</label><select id={`role-${user.id}`} value={user.role} disabled={user.role === "super_admin" || busyId === user.id} onChange={e => updateUser(user, { role: e.target.value as "student" | "instructor" })} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-xs disabled:opacity-50"><option value="student">Student</option><option value="instructor">Instructor</option><option value="super_admin">Super admin</option></select></div>
        <button type="button" disabled={user.role === "super_admin" || busyId === user.id} onClick={() => updateUser(user, { isActive: !user.is_active })} className={`rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40 ${user.is_active ? "border-emerald-400/30 text-emerald-300" : "border-red-400/30 text-red-300"}`}>{busyId === user.id ? "Saving…" : user.is_active ? "Active · Disable" : "Disabled · Enable"}</button>
      </article>)}
      {!users.length && <p className="rounded-xl border border-white/10 p-6 text-sm text-white/40">No user accounts found.</p>}
    </div>
    <p className="mt-5 text-xs leading-6 text-white/35">Showing up to 500 accounts. A disabled account is denied access by server-side authorization. Super-admin role assignment and removal must be performed through a separately controlled database operation.</p>
  </section>;
}
