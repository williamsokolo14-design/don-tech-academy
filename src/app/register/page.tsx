"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message || "Unable to create your account.");
        return;
      }
      const provision = await fetch("/api/profile/provision", { method: "POST" });
      if (provision.status === 401) {
        setNotice("Your account has been created. Check your email for verification instructions, then sign in to finish setting up your learner profile.");
        return;
      }
      if (!provision.ok) {
        setError("Your account was created, but your learner profile could not be prepared. Please sign in again or contact the academy.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 py-12 text-[#f5f0e6]">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111] p-8 shadow-2xl">
        <Link href="/" className="text-xs font-bold tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
        <h1 className="mt-8 text-3xl font-black">Create your account.</h1>
        <p className="mt-2 text-sm text-white/50">Registration creates a learner account.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm text-white/70">Full name
            <input required minLength={2} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
          </label>
          <label className="block text-sm text-white/70">Email address
            <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
          </label>
          <label className="block text-sm text-white/70">Password
            <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
            <span className="mt-1 block text-xs text-white/35">Use at least 8 characters.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          {notice && <p role="status" className="text-sm leading-6 text-emerald-300">{notice}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Creating account…" : "Create student account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-white/50">Already registered? <Link className="text-[#d6ad55] hover:underline" href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
