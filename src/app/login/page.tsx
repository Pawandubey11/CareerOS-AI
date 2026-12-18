"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password, ...(mode === "signup" ? { name } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to continue.");
      if (result.verificationRequired) { setMode("login"); setNotice(result.message || "Check your inbox to verify your email."); return; }
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to continue.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="grid min-h-screen place-items-center px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-7 shadow-2xl">
      <Link href="/" className="text-sm text-violet-300 hover:text-violet-200">← CareerOS AI</Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Your career workspace</p>
      <h1 className="mt-3 text-3xl font-semibold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-400">{mode === "login" ? "Sign in to continue to your workspace." : "Start with a private workspace for your career journey."}</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {mode === "signup" && <label className="block text-sm">Name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" maxLength={100} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-violet-400" /></label>}
        <label className="block text-sm">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" maxLength={254} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-violet-400" /></label>
        <label className="block text-sm">Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "signup" ? 12 : 1} maxLength={256} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-violet-400" />{mode === "signup" && <span className="mt-1 block text-xs text-slate-500">Use at least 12 characters.</span>}</label>
        {notice && <p role="status" className="rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{notice}</p>}\n        {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-violet-500 px-5 py-3 font-semibold text-white hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      {mode === "login" && <div className="mt-4 flex justify-between text-xs"><Link href="/forgot-password" className="text-violet-300">Forgot password?</Link><Link href="/verify-email" className="text-violet-300">Resend verification</Link></div>}\n      {mode === "login" && <div className="mt-4 flex justify-between text-xs"><Link href="/forgot-password" className="text-violet-300">Forgot password?</Link><Link href="/verify-email" className="text-violet-300">Resend verification</Link></div>}
      <p className="mt-6 text-center text-sm text-slate-400">{mode === "login" ? "New to CareerOS?" : "Already have an account?"} <button onClick={()=>{setMode(mode === "login" ? "signup" : "login");setError("");}} className="font-medium text-violet-300 hover:text-violet-200">{mode === "login" ? "Create an account" : "Sign in"}</button></p>
      <p className="mt-6 text-center text-xs leading-5 text-slate-500">Use a unique password. This account system is still under active development.</p>
    </section>
  </main>;
}
