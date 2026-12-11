"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, Lightbulb, Rocket, Wallet } from "lucide-react";
import { Alert, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { CITIES } from "@/lib/validators";
import { formatFcfa } from "@/lib/money";

type JobType = "OFFER" | "MISSION";

interface CategoryOption {
  slug: string;
  name: string;
  icon: string;
}

export function PostJobForm({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const [type, setType] = useState<JobType>("OFFER");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    requirements: "",
    categorySlug: categories[0]?.slug ?? "",
    city: "Cotonou",
    contractType: "FULL_TIME",
    experienceLevel: "INTERMEDIATE",
    salaryMin: "",
    salaryMax: "",
    budget: "",
    deadline: "",
  });

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload = {
        type,
        title: form.title,
        description: form.description,
        requirements: form.requirements || undefined,
        categorySlug: form.categorySlug,
        city: form.city,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : undefined,
        ...(type === "OFFER"
          ? {
              contractType: form.contractType,
              experienceLevel: form.experienceLevel,
              salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
              salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
            }
          : {
              budget: form.budget ? Number(form.budget) : undefined,
            }),
      };

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          typeof data.details === "object" && data.details
            ? Object.values(data.details as Record<string, string[]>).flat()[0] ?? data.error
            : data.error ?? "Publication impossible"
        );
      } else {
        router.push(`/jobs/${data.slug}`);
        router.refresh();
      }
    } catch {
      setError("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error ? <Alert>{error}</Alert> : null}

      {/* Type d'annonce */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setType("OFFER")}
          aria-pressed={type === "OFFER"}
          className={
            "rounded-xl border-2 p-3 text-left transition sm:p-4 " +
            (type === "OFFER" ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-300")
          }
        >
          <BriefcaseBusiness className={"h-6 w-6 " + (type === "OFFER" ? "text-brand-700" : "text-stone-400")} />
          <p className="mt-2 text-sm font-bold text-stone-900">Offre d&apos;emploi</p>
          <p className="text-xs text-stone-500">Recrutement salarié (CDI, CDD, stage…)</p>
        </button>
        <button
          type="button"
          onClick={() => setType("MISSION")}
          aria-pressed={type === "MISSION"}
          className={
            "rounded-xl border-2 p-3 text-left transition sm:p-4 " +
            (type === "MISSION" ? "border-gold-500 bg-amber-50" : "border-stone-200 bg-white hover:border-stone-300")
          }
        >
          <Wallet className={"h-6 w-6 " + (type === "MISSION" ? "text-amber-600" : "text-stone-400")} />
          <p className="mt-2 text-sm font-bold text-stone-900">Mission rémunérée</p>
          <p className="text-xs text-stone-500">Prestation ponctuelle payée via escrow</p>
        </button>
      </div>

      <Card className="space-y-4 p-6">
        <div>
          <Label htmlFor="title">Titre de l&apos;annonce</Label>
          <Input
            id="title"
            required
            minLength={5}
            maxLength={120}
            value={form.title}
            onChange={set("title")}
            placeholder={type === "OFFER" ? "Ex. Comptable confirmé(e)" : "Ex. Installation d'une étagère murale"}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="categorySlug">Secteur</Label>
            <Select id="categorySlug" value={form.categorySlug} onChange={set("categorySlug")}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="city">Ville</Label>
            <Select id="city" value={form.city} onChange={set("city")}>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description détaillée</Label>
          <Textarea
            id="description"
            required
            minLength={30}
            rows={6}
            value={form.description}
            onChange={set("description")}
            placeholder="Décrivez le travail attendu, les livrables, le contexte…"
          />
        </div>

        <div>
          <Label htmlFor="requirements">Profil / prérequis (optionnel)</Label>
          <Textarea
            id="requirements"
            rows={3}
            value={form.requirements}
            onChange={set("requirements")}
            placeholder="Expérience, outillage, disponibilité…"
          />
        </div>

        {type === "OFFER" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="contractType">Type de contrat</Label>
              <Select id="contractType" value={form.contractType} onChange={set("contractType")}>
                <option value="FULL_TIME">Temps plein</option>
                <option value="PART_TIME">Temps partiel</option>
                <option value="CONTRACT">CDD / Contrat</option>
                <option value="INTERNSHIP">Stage</option>
                <option value="FREELANCE">Freelance</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="experienceLevel">Expérience</Label>
              <Select id="experienceLevel" value={form.experienceLevel} onChange={set("experienceLevel")}>
                <option value="BEGINNER">Débutant</option>
                <option value="INTERMEDIATE">Intermédiaire</option>
                <option value="ADVANCED">Confirmé</option>
                <option value="EXPERT">Expert</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="salaryMin" hint="FCFA / mois">Salaire min.</Label>
              <Input id="salaryMin" type="number" min={0} step={10000} value={form.salaryMin} onChange={set("salaryMin")} placeholder="150000" />
            </div>
            <div>
              <Label htmlFor="salaryMax" hint="FCFA / mois">Salaire max.</Label>
              <Input id="salaryMax" type="number" min={0} step={10000} value={form.salaryMax} onChange={set("salaryMax")} placeholder="250000" />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div>
              <Label htmlFor="budget" hint={`min. ${formatFcfa(500)}`}>Budget de la mission (FCFA)</Label>
              <Input id="budget" type="number" min={500} step={500} required value={form.budget} onChange={set("budget")} placeholder="50000" />
            </div>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-amber-800">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Ce budget sera <strong>bloqué via mobile money</strong> après sélection du
                prestataire, puis libéré à la validation du travail. Une commission de 10 %
                (plafonnée à 25 000 FCFA) est prélevée sur les paiements réussis.
              </span>
            </p>
          </div>
        )}

        <div>
          <Label htmlFor="deadline">Date limite (optionnel)</Label>
          <Input id="deadline" type="date" value={form.deadline} onChange={set("deadline")} />
        </div>
      </Card>

      <Button type="submit" size="lg" disabled={loading} className="w-full">
        <Rocket className="h-4 w-4" />
        {loading ? "Publication…" : "Publier l'annonce"}
      </Button>
    </form>
  );
}
