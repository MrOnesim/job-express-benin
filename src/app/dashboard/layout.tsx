import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Banknote,
  ClipboardList,
  FileStack,
  LayoutDashboard,
  PlusCircle,
} from "lucide-react";
import { getActiveSession } from "@/lib/api";
import { clsx } from "@/lib/clsx";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getActiveSession();
  if (!session) redirect("/login?next=/dashboard");

  const isEmployer = session.role === "EMPLOYER" || session.role === "ADMIN";

  const links = [
    { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard, show: true },
    { href: "/dashboard/post", label: "Publier une annonce", icon: PlusCircle, show: true },
    { href: "/dashboard/postings", label: isEmployer ? "Mes annonces & candidatures" : "Mes annonces", icon: FileStack, show: true },
    { href: "/dashboard/applications", label: "Mes candidatures", icon: ClipboardList, show: true },
    { href: "/dashboard/missions", label: "Missions & paiements", icon: Banknote, show: true },
  ].filter((l) => l.show);

  return (
    <div className="container-page py-10">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <div className="mb-5 rounded-xl border border-stone-200 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Connecté</p>
            <p className="mt-1 truncate font-bold text-stone-900">{session.name}</p>
            <p className="truncate text-xs text-stone-500">{session.email}</p>
            <p className="mt-2 inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700">
              {session.role === "EMPLOYER" ? "Employeur" : session.role === "ADMIN" ? "Administrateur" : "Candidat"}
            </p>
          </div>
          <nav className="space-y-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-brand-50 hover:text-brand-700"
              >
                <l.icon className="h-4 w-4" />
                {l.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className={clsx("min-w-0")}>{children}</main>
      </div>
    </div>
  );
}
