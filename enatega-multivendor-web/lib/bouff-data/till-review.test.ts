import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));
vi.mock("./config", () => ({ RESTAURANT_SLUG: "bouff", SUPABASE_URL: "https://example.test", SUPABASE_PUBLISHABLE_KEY: "test" }));
import { counterTillClose, counterTillDetails } from "./counter";

describe("vérification de clôture", () => {
  beforeEach(() => rpc.mockReset());
  it("consulte une page avec la session du caissier, sans charger toutes les commandes", async () => {
    rpc.mockResolvedValue({ data: { orders: [], summary: { sales_fcfa: 24800 } }, error: null });
    expect((await counterTillDetails("test-token", 50)).summary.sales_fcfa).toBe(24800);
    expect(rpc).toHaveBeenCalledWith("counter_till_details", { p_token: "test-token", p_offset: 50 });
  });
  it("confirme uniquement le total et les nombres de ventes et annulations vérifiés", async () => {
    rpc.mockResolvedValue({ data: { gap_fcfa: 0 }, error: null });
    await counterTillClose("test-token", 20000, 4800, "", { period_start: "2026-12-17T03:00:00Z", orders_count: 8, sales_fcfa: 24800, cancelled_count: 2, pending_count: 1 });
    expect(rpc).toHaveBeenCalledWith("counter_till_close_reviewed", {
      p_token: "test-token", p_cash_counted: 20000, p_momo: 4800, p_note: null,
      p_expected_sales: 24800, p_expected_count: 8, p_expected_cancelled: 2,
    });
  });
  it("n’annonce pas une clôture réussie quand des ventes ont changé", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "Les ventes ont changé. Actualise le détail avant de clôturer." } });
    await expect(counterTillClose("test-token", 1000, 0, "", { period_start: "2026-12-17T03:00:00Z", orders_count: 1, sales_fcfa: 1000, cancelled_count: 0, pending_count: 0 })).rejects.toThrow("Les ventes ont changé");
  });
});