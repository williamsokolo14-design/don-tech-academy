"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message || "Unable to sign in. Check your details and try again.");
        return;
      }
      const provision = await fetch("/api/profile/provision", { method: "POST" });
      if (!provision.ok) {
        setError("You are signed in, but your learner profile could not be prepared. Please contact the academy administrator.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 py-12 text-[#f5f0e6]">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111] p-5 shadow-2xl sm:rounded-3xl sm:p-8">
        <Link href="/" className="text-xs font-bold tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
        <h1 className="mt-6 text-2xl font-black sm:mt-8 sm:text-3xl">Welcome back.</h1>
        <p className="mt-2 text-sm text-white/50">Sign in to continue your learning journey.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm text-white/70">Email address
            <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
          </label>
          <label className="block text-sm text-white/70">Password
            <input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
          </label>
          <div className="-mt-2 text-right"><Link href="/forgot-password" className="text-xs text-[#d6ad55] hover:underline">Forgot password?</Link></div>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-white/50">New to the academy? <Link className="text-[#d6ad55] hover:underline" href="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
