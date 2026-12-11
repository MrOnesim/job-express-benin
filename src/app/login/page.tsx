import { Suspense } from "react";
import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace Job Express Bénin.",
};

export default function LoginPage() {
  return (
    <main className="container-page flex justify-center py-8 sm:py-14">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">Bon retour !</h1>
        <p className="mt-1 text-sm text-stone-500">
          Connectez-vous pour gérer vos candidatures, missions et paiements.
        </p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-stone-400">Chargement du formulaire…</p>}>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-stone-500">
          Pas encore de compte ?{" "}
          <a href="/register" className="font-semibold text-brand-700 hover:underline">
            Créer un compte gratuit
          </a>
        </p>
      </Card>
    </main>
  );
}
