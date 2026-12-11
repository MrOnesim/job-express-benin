import { Suspense } from "react";
import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Rejoignez Job Express Bénin : candidat, prestataire ou employeur.",
};

export default function RegisterPage() {
  return (
    <main className="container-page flex justify-center py-8 sm:py-14">
      <Card className="w-full max-w-lg p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">Créer mon compte</h1>
        <p className="mt-1 text-sm text-stone-500">
          Gratuit. Un numéro béninois valide est requis pour les paiements mobile money.
        </p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-stone-400">Chargement du formulaire…</p>}>
            <RegisterForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-stone-500">
          Déjà inscrit ?{" "}
          <a href="/login" className="font-semibold text-brand-700 hover:underline">
            Se connecter
          </a>
        </p>
      </Card>
    </main>
  );
}
