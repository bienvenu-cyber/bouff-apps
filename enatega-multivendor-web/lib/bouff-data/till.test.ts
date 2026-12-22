import { describe, expect, it } from "vitest";
import { canEditCounterOrder, editSettlement, normalizeTable } from "./till";

describe("modification d'une commande payée", () => {
  it("demande la différence quand le total augmente", () => {
    expect(editSettlement(2500, 3500)).toEqual({ kind: "collect", amount: 1000 });
  });
  it("rend la différence quand le total baisse", () => {
    expect(editSettlement(4000, 3000)).toEqual({ kind: "refund", amount: 1000 });
  });
  it("ne demande rien quand le total ne change pas", () => {
    expect(editSettlement(3000, 3000)).toEqual({ kind: "none", amount: 0 });
  });
  it("n'autorise la modification qu'avant l'acceptation par la cuisine", () => {
    expect(canEditCounterOrder("received")).toBe(true);
    expect(canEditCounterOrder("in_kitchen")).toBe(false);
    expect(canEditCounterOrder("ready")).toBe(false);
    expect(canEditCounterOrder("cancelled")).toBe(false);
  });
});

describe("numéro de table", () => {
  it("est facultatif et ignoré à emporter", () => {
    expect(normalizeTable(true, "  ")).toBeNull();
    expect(normalizeTable(false, "5")).toBeNull();
    expect(normalizeTable(true, " 5 ")).toBe("5");
  });
  it("est limité à 12 caractères", () => {
    expect(normalizeTable(true, "Terrasse-gauche-2")).toHaveLength(12);
  });
});

describe("clôture de caisse", () => {
  it("compare espèces comptées + MoMo reçu au total des ventes", async () => {
    const { closureGap } = await import("./till");
    expect(closureGap(25000, 16000, 9000)).toBe(0);
    expect(closureGap(25000, 15000, 9000)).toBe(-1000);
    expect(closureGap(25000, 16500, 9000)).toBe(500);
  });
});

import { tillAlert as alertOf, tillDayLabel as dayLabel } from "./till";

describe("alerte de clôture", () => {
  it("signale une journée précédente non clôturée à toute heure", () => {
    const late = [{ day: "2026-12-21", orders_count: 7 }];
    expect(alertOf({ today_count: 0, late }, 10 * 60)).toEqual({ kind: "late", days: late });
    expect(alertOf({ today_count: 4, late }, 23 * 60)?.kind).toBe("late");
  });
  it("rappelle la clôture dès 22 h 30 (fermeture 23 h 30) s'il y a des ventes du jour", () => {
    expect(alertOf({ today_count: 4, late: [] }, 22 * 60 + 29)).toBeNull();
    expect(alertOf({ today_count: 4, late: [] }, 22 * 60 + 30)?.kind).toBe("evening");
    expect(alertOf({ today_count: 4, late: [] }, 23 * 60 + 30)?.kind).toBe("evening");
    expect(alertOf({ today_count: 4, late: [] }, 2 * 60)?.kind).toBe("evening");
    expect(alertOf({ today_count: 0, late: [] }, 23 * 60 + 30)).toBeNull();
  });
  it("affiche la journée en clair", () => {
    expect(dayLabel("2026-12-21")).toBe("lundi 21/12");
  });
});
