import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import IntegrationPanel from "./integration-panel";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const google = await prisma.connectedAccount.findUnique({
    where: { userId_provider: { userId: user.id, provider: "GOOGLE" } },
    select: { accountEmail: true },
  });
  return <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
    <Link href="/" className="text-sm text-violet-300">← Dashboard</Link>
    <header className="mt-7 mb-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Connected services</p><h1 className="mt-2 text-3xl font-semibold">Email & Calendar integrations</h1><p className="mt-2 text-sm text-slate-400">Connect Google to bring application correspondence and interview scheduling into CareerOS.</p></header>
    <IntegrationPanel connectedEmail={google?.accountEmail ?? null}/>
  </main>;
}
