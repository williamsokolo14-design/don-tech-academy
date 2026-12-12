"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`
      });
      if (result.error) throw new Error(result.error.message || "Password reset could not be requested.");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Password reset could not be requested. Try again later.");
    } finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 py-12 text-[#f5f0e6]"><section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111] p-8">
    <Link href="/" className="text-xs font-bold tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
    <h1 className="mt-8 text-3xl font-black">Reset your password</h1>
    {sent ? <div className="mt-5 space-y-4"><p className="text-sm leading-7 text-white/60">If an account exists for that email address, password reset instructions will be sent to it. Check your inbox and spam folder.</p><Link href="/login" className="inline-block text-sm text-[#d6ad55]">Return to sign in →</Link></div> :
      <form onSubmit={submit} className="mt-7 space-y-5"><p className="text-sm text-white/50">Enter the email address associated with your academy account.</p><label className="block text-sm text-white/70">Email address<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" /></label>{error && <p role="alert" className="text-sm text-red-400">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Sending…" : "Send reset instructions"}</button><p className="text-center text-sm text-white/45"><Link href="/login" className="text-[#d6ad55]">Back to sign in</Link></p></form>}
  </section></main>;
}
