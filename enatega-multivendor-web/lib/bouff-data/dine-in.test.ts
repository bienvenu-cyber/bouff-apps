import { describe, expect, it } from "vitest";
import { dineInIdentity, dineInReady } from "./dine-in";

describe("commande sur place sans compte", () => {
  it("accepte un prénom seul, sans numéro", () => {
    expect(dineInIdentity(" Awa ", "")).toEqual({ name: "Awa", phone: null });
  });
  it("refuse une commande sans prénom", () => {
    expect(dineInReady("", "0199927442")).toBe(false);
  });
  it("garde le numéro facultatif pour les points et refuse un numéro incomplet", () => {
    expect(dineInIdentity("Awa", "01 99 92 74 42").phone).toBe("01 99 92 74 42");
    expect(dineInReady("Awa", "0199")).toBe(false);
  });
});
