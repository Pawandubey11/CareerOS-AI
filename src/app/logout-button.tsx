"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: "{}",
      });
      router.replace("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return <button onClick={logout} disabled={busy} className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300 hover:border-violet-300/40 disabled:opacity-60">{busy ? "Signing out…" : "Sign out"}</button>;
}
