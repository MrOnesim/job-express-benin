"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BriefcaseBusiness, UserRoundSearch } from "lucide-react";
import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { CITIES } from "@/lib/validators";

type Role = "CANDIDATE" | "EMPLOYER";

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = (params.get("role") === "EMPLOYER" ? "EMPLOYER" : "CANDIDATE") as Role;

  const [role, setRole] = useState<Role>(initialRole);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    company: "",
    city: "Cotonou",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role, company: role === "EMPLOYER" ? form.company : undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          typeof data.details === "object" && data.details
            ? Object.values(data.details as Record<string, string[]>).flat()[0] ?? data.error
            : data.error ?? "Inscription impossible"
        );
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert>{error}</Alert> : null}

      {/* Choix du profil */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setRole("CANDIDATE")}
          aria-pressed={role === "CANDIDATE"}
          className={
            "rounded-xl border-2 p-3 text-left transition sm:p-4 " +
            (role === "CANDIDATE"
              ? "border-brand-600 bg-brand-50"
              : "border-stone-200 bg-white hover:border-stone-300")
          }
        >
          <UserRoundSearch className={"h-6 w-6 " + (role === "CANDIDATE" ? "text-brand-700" : "text-stone-400")} />
          <p className="mt-2 text-sm font-bold text-stone-900">Candidat / Prestataire</p>
          <p className="text-xs text-stone-500">Je cherche un emploi ou des missions payées</p>
        </button>
        <button
          type="button"
          onClick={() => setRole("EMPLOYER")}
          aria-pressed={role === "EMPLOYER"}
          className={
            "rounded-xl border-2 p-3 text-left transition sm:p-4 " +
            (role === "EMPLOYER"
              ? "border-gold-500 bg-amber-50"
              : "border-stone-200 bg-white hover:border-stone-300")
          }
        >
          <BriefcaseBusiness className={"h-6 w-6 " + (role === "EMPLOYER" ? "text-amber-600" : "text-stone-400")} />
          <p className="mt-2 text-sm font-bold text-stone-900">Employeur / Client</p>
          <p className="text-xs text-stone-500">Je recrute ou je délègue des missions</p>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">Prénom</Label>
          <Input id="firstName" required minLength={2} value={form.firstName} onChange={set("firstName")} />
        </div>
        <div>
          <Label htmlFor="lastName">Nom</Label>
          <Input id="lastName" required minLength={2} value={form.lastName} onChange={set("lastName")} />
        </div>
      </div>

      {role === "EMPLOYER" && (
        <div>
          <Label htmlFor="company">Nom de l&apos;entreprise ou de l&apos;activité</Label>
          <Input id="company" required minLength={2} value={form.company} onChange={set("company")} placeholder="Ex. TechnoBénin SARL" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={form.email} onChange={set("email")} placeholder="vous@exemple.bj" />
        </div>
        <div>
          <Label htmlFor="phone" hint="+229">Téléphone</Label>
          <Input id="phone" required value={form.phone} onChange={set("phone")} placeholder="+229 97 00 00 00" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="city">Ville</Label>
          <Select id="city" value={form.city} onChange={set("city")}>
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="password" hint="8 caractères min.">Mot de passe</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
          />
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Création du compte…" : "Créer mon compte"}
      </Button>

      <p className="text-center text-xs text-stone-400">
        En créant un compte, vous acceptez que vos données de contact soient visibles des
        utilisateurs avec lesquels vous interagissez.
      </p>
    </form>
  );
}
