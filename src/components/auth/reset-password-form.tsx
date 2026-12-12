"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!token) { setError("This password reset link is invalid or incomplete."); return; }
    if (password.length < 8) { setError("Use a password with at least 8 characters."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message || "Password could not be reset.");
      setSuccess(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Password reset failed. Request a new reset link.");
    } finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 py-12 text-[#f5f0e6]"><section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111] p-8">
    <Link href="/" className="text-xs font-bold tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
    <h1 className="mt-8 text-3xl font-black">Choose a new password</h1>
    {success ? <div className="mt-5 space-y-4"><p className="text-sm leading-7 text-white/60">Your password has been updated. You can now sign in with the new password.</p><Link href="/login" className="inline-block text-sm text-[#d6ad55]">Continue to sign in →</Link></div> :
      <form onSubmit={submit} className="mt-7 space-y-5"><label className="block text-sm text-white/70">New password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" /></label><label className="block text-sm text-white/70">Confirm new password<input required type="password" minLength={8} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" /></label>{error && <p role="alert" className="text-sm text-red-400">{error}</p>}<button disabled={busy || !token} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Updating…" : "Update password"}</button>{!token && <p className="text-sm text-white/45">The reset link may have expired. <Link href="/forgot-password" className="text-[#d6ad55]">Request another link</Link>.</p>}</form>}
  </section></main>;
}
