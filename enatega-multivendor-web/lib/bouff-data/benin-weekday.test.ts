import { describe, expect, it } from "vitest";
import { beninWeekday } from "./catalog";

// Le plat du jour suit l'heure du Bénin (UTC+1), quel que soit le réglage de l'appareil.
describe("beninWeekday", () => {
  it("passe au jour suivant à minuit au Bénin (23 h UTC)", () => {
    // Samedi 19/12/2026 22:59 UTC = samedi 23:59 au Bénin
    expect(beninWeekday(Date.UTC(2026, 11, 19, 22, 59))).toBe(6);
    // Samedi 19/12/2026 23:00 UTC = dimanche 00:00 au Bénin
    expect(beninWeekday(Date.UTC(2026, 11, 19, 23, 0))).toBe(0);
  });
  it("reste le même jour en pleine journée", () => {
    expect(beninWeekday(Date.UTC(2026, 11, 21, 12, 0))).toBe(1);
  });
});
