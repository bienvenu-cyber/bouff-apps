// Commande sur place après le scan du QR : seul le prénom est obligatoire ;
// le numéro est facultatif et ne sert qu'à rattacher les points.
export function dineInIdentity(name?: string | null, phone?: string | null): { name: string; phone: string | null } {
  const first = (name ?? "").trim().replace(/\s+/g, " ");
  if (first.length < 2 || first.length > 30) throw new Error("Indique ton prénom pour que le service te reconnaisse.");
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits && (digits.length < 8 || digits.length > 13)) {
    throw new Error("Numéro invalide. Laisse la case vide si tu ne veux pas de points.");
  }
  return { name: first, phone: digits ? (phone ?? "").trim() : null };
}

export function dineInReady(name: string, phone: string): boolean {
  try { dineInIdentity(name, phone); return true; } catch { return false; }
}
