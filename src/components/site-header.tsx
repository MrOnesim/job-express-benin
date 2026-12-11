import Link from "next/link";
import { BriefcaseBusiness, LayoutDashboard, LogIn, PlusCircle, ShieldCheck } from "lucide-react";
import { getActiveSession } from "@/lib/api";
import { ButtonLink } from "@/components/ui";
import { LogoutButton } from "@/components/logout-button";

export async function SiteHeader() {
  const session = await getActiveSession();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <BriefcaseBusiness className="h-5 w-5" />
          </span>
          <span className="text-lg">
            Job<span className="text-brand-600">Express</span>
            <span className="ml-1 hidden text-xs font-bold uppercase tracking-widest text-gold-500 sm:inline">Bénin</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
          <Link href="/jobs" className="hover:text-brand-700">
            Offres &amp; missions
          </Link>
          <Link href="/jobs?type=MISSION" className="hover:text-brand-700">
            Missions payées
          </Link>
          <Link href="/#comment-ca-marche" className="hover:text-brand-700">
            Comment ça marche
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              {session.role === "ADMIN" ? (
                <ButtonLink href="/admin" variant="ghost" size="sm">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </ButtonLink>
              ) : (
                <ButtonLink href="/dashboard/post" variant="ghost" size="sm">
                  <PlusCircle className="h-4 w-4" />
                  Publier
                </ButtonLink>
              )}
              <ButtonLink href="/dashboard" size="sm">
                <LayoutDashboard className="h-4 w-4" />
                Espace {session.role === "EMPLOYER" ? "recruteur" : "personnel"}
              </ButtonLink>
              <LogoutButton />
            </>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm">
                <LogIn className="h-4 w-4" />
                Connexion
              </ButtonLink>
              <ButtonLink href="/register" size="sm">
                Créer un compte
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
