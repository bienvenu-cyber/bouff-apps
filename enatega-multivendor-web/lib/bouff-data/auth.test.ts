import { describe, expect, it } from "vitest";
import { authMessage } from "./auth";

describe("messages de connexion", () => {
  it("demande la confirmation de l'e-mail tant qu'elle n'est pas faite", () => {
    expect(authMessage({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe(
      "E-mail pas encore confirmé. Ouvrez le lien reçu par e-mail.",
    );
  });
  it("ne révèle pas lequel de l'e-mail ou du mot de passe est faux", () => {
    expect(authMessage({ message: "Invalid login credentials" })).toBe(
      "E-mail ou mot de passe incorrect.",
    );
  });
  it("renvoie vers la connexion quand le compte existe déjà", () => {
    expect(authMessage({ message: "User already registered" })).toBe(
      "Un compte existe déjà avec cet e-mail. Connectez-vous.",
    );
  });
});
