import { beforeEach, describe, expect, it, vi } from "vitest";
const { notify, rpc } = vi.hoisted(() => ({ notify: vi.fn(), rpc: vi.fn() }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: notify }));
vi.mock("./bouff-service", () => ({ callRpc: rpc }));
import { closureEmail, sendClosureEmail, type ClosureReport } from "./closure-email";
import { POST } from "../../app/api/counter/closure-email/route";

const report: ClosureReport = {
  closure_id: "84fb681b-d09a-484f-8de3-bee6030999bc", restaurant: "BOUFF", day: "2026-12-26",
  closed_at: "2026-12-26T22:14:30Z", cashier_name: "Houlfah", orders_count: 1,
  cancelled_count: 1, sales_fcfa: 1500, cash_counted_fcfa: 500, momo_fcfa: 1000,
  gap_fcfa: 0, note: null,
  orders: [
    { order_number: "BF-test", created_at: "2026-12-26T20:00:00Z", type: "Sur place", table_label: "2", cancelled: false, cancel_reason: null, total_fcfa: 1500,
      lines: [{ name: "Hamburger", variant: "Seul", quantity: 1, total_fcfa: 1500, options: ["Sauce BOUFF"] }] },
    { order_number: "BF-cancel", created_at: "2026-12-26T21:00:00Z", type: "À emporter", table_label: null, cancelled: true, cancel_reason: "Erreur", total_fcfa: 500, lines: [] },
  ],
};
const token = "a".repeat(64);
beforeEach(() => { rpc.mockReset(); notify.mockReset(); });
describe("e-mail de clôture", () => {
  it("reprend le total enregistré, pas le total incluant les annulations", () => {
    const email = closureEmail(report);
    expect(email.text).toContain("TOTAL CLÔTURE : 1 500 F");
    expect(email.text).toContain("MoMo déclaré : 1 000 F");
    expect(email.text).toContain("Hamburger (Seul) · Sauce BOUFF");
    expect(email.text).toContain("ANNULÉE (hors total)");
    expect(email.text).toContain("23:14");
  });
  it("utilise la session vérifiée et une clé identique pour les réessais", async () => {
    rpc.mockResolvedValue(report); notify.mockResolvedValue({ sent: true });
    await sendClosureEmail(token, report.closure_id);
    await sendClosureEmail(token, report.closure_id);
    expect(rpc).toHaveBeenCalledWith("counter_closure_owner_report", { p_token: token, p_closure_id: report.closure_id });
    expect(notify.mock.calls[0][1].idempotencyKey).toBe(`bouff-closure-${report.closure_id}`);
    expect(notify.mock.calls[1][1].idempotencyKey).toBe(notify.mock.calls[0][1].idempotencyKey);
    expect(notify.mock.calls[0][0]).not.toHaveProperty("to");
  });
  it("n'envoie rien si la session ne donne pas accès à la clôture", async () => {
    rpc.mockRejectedValue(new Error("Clôture introuvable"));
    await expect(sendClosureEmail(token, report.closure_id)).rejects.toThrow();
    expect(notify).not.toHaveBeenCalled();
  });
  it("refuse l'appel sans session", async () => {
    const response = await POST(new Request("http://localhost/api/counter/closure-email", { method: "POST", body: JSON.stringify({ closureId: report.closure_id }) }));
    expect(response.status).toBe(401); expect(notify).not.toHaveBeenCalled();
  });
  it("ignore les montants et destinataires soumis par le navigateur", async () => {
    rpc.mockResolvedValue(report); notify.mockResolvedValue({ sent: true });
    const response = await POST(new Request("http://localhost/api/counter/closure-email", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ closureId: report.closure_id, sales_fcfa: 999999, to: "other@example.test" }) }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sent: true });
    expect(notify.mock.calls[0][0].text).toContain("TOTAL CLÔTURE : 1 500 F");
    expect(notify.mock.calls[0][0]).not.toHaveProperty("to");
  });
});