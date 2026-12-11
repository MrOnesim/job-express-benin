import { describe, it, expect } from "vitest";
import { slugify, uniqueSlug } from "../src/lib/slug";

describe("slugify", () => {
  it("minuscule, accents retirés, espaces en tirets", () => {
    expect(slugify("Création d'un Site Vitrine")).toBe("creation-d-un-site-vitrine");
  });

  it("gère les caractères accentués béninois", () => {
    expect(slugify("Réparation fuite d'eau à Cotonou")).toBe("reparation-fuite-d-eau-a-cotonou");
  });

  it("nettoie les tirets de bord", () => {
    expect(slugify("  -- Hello World --  ")).toBe("hello-world");
  });

  it("limite la longueur à 60 caractères", () => {
    const long = "a".repeat(100);
    expect(slugify(long).length).toBeLessThanOrEqual(60);
  });
});

describe("uniqueSlug", () => {
  it("produit base + suffixe aléatoire", () => {
    const slug = uniqueSlug("Développeur React");
    expect(slug).toMatch(/^developpeur-react-[a-z0-9]{5}$/);
  });

  it("produit des valeurs distinctes", () => {
    const set = new Set(Array.from({ length: 20 }, () => uniqueSlug("test")));
    expect(set.size).toBe(20);
  });

  it("retombe sur 'annonce' si vide", () => {
    expect(uniqueSlug("!!!")).toMatch(/^annonce-[a-z0-9]{5}$/);
  });
});
