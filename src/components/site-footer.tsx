import Link from "next/link";
import { BriefcaseBusiness, Heart } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-stone-200 bg-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <BriefcaseBusiness className="h-4 w-4" />
            </span>
            Job<span className="-ml-2 text-brand-600">Express</span>&nbsp;Bénin
          </div>
          <p className="mt-3 max-w-sm text-sm text-stone-500">
            La plateforme qui connecte les talents béninois aux employeurs et aux clients :
            offres d&apos;emploi salariées et missions payées en mobile money, avec argent
            séquestré pour un paiement garanti.
          </p>
          <p className="mt-4 text-xs text-stone-400">
            Montants en franc CFA (XOF) · Paiements MTN MoMo, Moov Money, Celtiis Cash
          </p>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-stone-800">Plateforme</p>
          <ul className="space-y-2 text-sm text-stone-500">
            <li><Link href="/jobs" className="hover:text-brand-700">Toutes les annonces</Link></li>
            <li><Link href="/jobs?type=OFFER" className="hover:text-brand-700">Offres d&apos;emploi</Link></li>
            <li><Link href="/jobs?type=MISSION" className="hover:text-brand-700">Missions rémunérées</Link></li>
            <li><Link href="/register" className="hover:text-brand-700">Créer un compte</Link></li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-stone-800">Ressources</p>
          <ul className="space-y-2 text-sm text-stone-500">
            <li><a href="/#comment-ca-marche" className="hover:text-brand-700">Comment ça marche</a></li>
            <li><a href="/#escrow" className="hover:text-brand-700">Paiement séquestré (escrow)</a></li>
            <li><a href="/api/health" className="hover:text-brand-700">État du service</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-100 py-5">
        <p className="container-page flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-stone-400">
          © {new Date().getFullYear()} Job Express Bénin · Cotonou, Bénin · Fait avec
          <Heart className="h-3.5 w-3.5 fill-flame-500 text-flame-500" />
          pour les talents du 229
        </p>
      </div>
    </footer>
  );
}
