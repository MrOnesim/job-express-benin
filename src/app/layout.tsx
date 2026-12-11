import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  // URLs absolues pour les images OpenGraph (évite http://localhost:3000 en prod).
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://job-express-benin-gules.vercel.app"
  ),
  title: {
    default: "Job Express Bénin — Emplois & missions payées en mobile money",
    template: "%s · Job Express Bénin",
  },
  description:
    "Trouvez un emploi ou une mission au Bénin. Offres salariées et missions payées en mobile money (MTN, Moov, Celtiis) avec paiement séquestré garanti.",
  openGraph: {
    title: "Job Express Bénin",
    description:
      "Emplois salariés et missions rémunérées au Bénin, paiement mobile money sécurisé par séquestre.",
    locale: "fr_BJ",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
