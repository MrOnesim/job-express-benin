import { describe, it, expect } from "vitest";
import { computeEscrowSplit, formatFcfa, formatSalary, MIN_MISSION_BUDGET, PLATFORM_FEE_RATE } from "../src/lib/money";

describe("computeEscrowSplit", () => {
  it("applique 10% de commission sur un budget standard", () => {
    const split = computeEscrowSplit(250_000);
    expect(split).toEqual({ amount: 250_000, fee: 25_000, workerAmount: 225_000 });
  });

  it("calcule correctement un petit budget", () => {
    const split = computeEscrowSplit(30_000);
    expect(split.fee).toBe(3_000);
    expect(split.workerAmount).toBe(27_000);
  });

  it("plafonne la commission à 25 000 FCFA", () => {
    const split = computeEscrowSplit(1_000_000);
    expect(split.fee).toBe(25_000);
    expect(split.workerAmount).toBe(975_000);
  });

  it("rejette un budget sous le minimum", () => {
    expect(() => computeEscrowSplit(MIN_MISSION_BUDGET - 1)).toThrow(RangeError);
  });

  it("rejette un montant non entier", () => {
    expect(() => computeEscrowSplit(1000.5)).toThrow(RangeError);
  });
});

describe("formatFcfa", () => {
  it("formate avec espaces milliers et suffixe FCFA", () => {
    expect(formatFcfa(25000)).toBe("25 000 FCFA");
    expect(formatFcfa(1_200_000)).toBe("1 200 000 FCFA");
  });

  it("gère zéro", () => {
    expect(formatFcfa(0)).toBe("0 FCFA");
  });
});

describe("formatSalary", () => {
  it("formate une fourchette", () => {
    expect(formatSalary(150000, 250000)).toBe("150 000 FCFA – 250 000 FCFA / mois");
  });

  it("formate un minimum seul", () => {
    expect(formatSalary(120000, null)).toBe("À partir de 120 000 FCFA / mois");
  });

  it("retourne négociation sans valeurs", () => {
    expect(formatSalary(null, null)).toBe("Salaire à négocier");
  });
});

describe("constantes", () => {
  it("taux de commission à 10%", () => {
    expect(PLATFORM_FEE_RATE).toBe(0.1);
  });
});
