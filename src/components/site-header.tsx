import Link from "next/link";
import { BriefcaseBusiness, LayoutDashboard, LogIn, PlusCircle, ShieldCheck } from "lucide-react";
import { getActiveSession } from "@/lib/api";
import { ButtonLink } from "@/components/ui";
import { LogoutButton } from "@/components/logout-button";

export async function SiteHeader() {
  const session = await getActiveSession();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white sm:h-9 sm:w-9">
            <BriefcaseBusiness className="h-5 w-5" />
          </span>
          <span className="text-base sm:text-lg">
            Job<span className="text-brand-600">Express</span>
            <span className="ml-1 hidden text-xs font-bold uppercase tracking-widest text-gold-500 md:inline">
              Bénin
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-3 whitespace-nowrap text-xs font-medium text-stone-600 md:flex lg:gap-6 lg:text-sm">
          <Link href="/jobs" className="hover:text-brand-700">
            Offres &amp; missions
          </Link>
          <Link href="/jobs?type=MISSION" className="hover:text-brand-700">
            Missions payées
          </Link>
          <Link href="/#comment-ca-marche" className="hidden hover:text-brand-700 lg:inline">
            Comment ça marche
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {session ? (
            <>
              {session.role === "ADMIN" ? (
                <ButtonLink href="/admin" variant="ghost" size="sm" className="!px-2 sm:!px-3.5">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </ButtonLink>
              ) : (
                <ButtonLink href="/dashboard/post" variant="ghost" size="sm" className="!px-2 sm:!px-3.5">
                  <PlusCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">Publier</span>
                </ButtonLink>
              )}
              <ButtonLink href="/dashboard" size="sm" className="!px-2 sm:!px-3.5">
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Espace {session.role === "EMPLOYER" ? "recruteur" : "personnel"}</span>
              </ButtonLink>
              <LogoutButton />
            </>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="!px-2 sm:!px-3.5">
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline">Connexion</span>
              </ButtonLink>
              <ButtonLink href="/register" size="sm" className="!px-2.5 sm:!px-3.5">
                <span className="sm:hidden">S&apos;inscrire</span>
                <span className="hidden sm:inline">Créer un compte</span>
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
