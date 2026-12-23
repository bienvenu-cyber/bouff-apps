import { bouffDb } from "./supabase";
import { GUEST_STORAGE_KEY } from "./config";

export interface GuestIdentity {
  name: string;
  phone: string;
}

export function getGuest(): GuestIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GuestIdentity) : null;
  } catch {
    return null;
  }
}

export function setGuest(identity: GuestIdentity) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(identity));
}

function sessionPayload(session: {
  access_token: string;
  expires_at?: number;
  user: { id: string; email?: string | null };
}) {
  return {
    userId: session.user.id,
    token: session.access_token,
    tokenExpiration: String((session.expires_at ?? 0) * 1000),
    isActive: true,
    email: session.user.email ?? null,
  };
}

// Messages du service de connexion, traduits pour le client.
export function authMessage(error: { message?: string; code?: string } | null | undefined): string {
  const code = error?.code ?? "";
  const raw = (error?.message ?? "").toLowerCase();
  if (code === "email_not_confirmed" || raw.includes("email not confirmed"))
    return "E-mail pas encore confirmé. Ouvrez le lien reçu par e-mail.";
  if (code === "invalid_credentials" || raw.includes("invalid login credentials"))
    return "E-mail ou mot de passe incorrect.";
  if (code === "user_already_exists" || raw.includes("already registered"))
    return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
  if (code === "over_email_send_rate_limit" || raw.includes("rate limit") || raw.includes("security purposes"))
    return "Trop de demandes. Patientez une minute puis réessayez.";
  if (code === "weak_password" || raw.includes("password should"))
    return "Mot de passe trop faible : 8 caractères minimum, avec une lettre et un chiffre.";
  return error?.message || "Une erreur est survenue. Réessayez.";
}

// À la première connexion après confirmation de l'e-mail, le compte n'a pas
// encore de fiche client : on la crée à partir des informations d'inscription.
async function ensureProfile(user: { id: string; user_metadata?: Record<string, unknown> | null }) {
  const db = bouffDb();
  try {
    const { data: existing } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!existing) {
      const meta = user.user_metadata ?? {};
      const name = String(meta["full_name"] ?? meta["name"] ?? "").trim();
      const phone = String(meta["phone"] ?? "").trim();
      await db.from("profiles").upsert({ id: user.id, full_name: name || null, phone: phone || null });
    }
    await db
      .from("user_roles")
      .upsert(
        { user_id: user.id, role: "client" },
        { onConflict: "user_id,role,restaurant_id", ignoreDuplicates: true },
      );
  } catch {
    /* la connexion reste valable ; la fiche sera recréée au prochain passage */
  }
}

export async function login(variables: {
  email?: string;
  password?: string;
  type?: string;
  name?: string;
}) {
  const db = bouffDb();
  if (!variables.email || !variables.password) {
    throw new Error("E-mail et mot de passe requis.");
  }
  const { data, error } = await db.auth.signInWithPassword({
    email: variables.email.trim().toLowerCase(),
    password: variables.password,
  });
  if (error) throw new Error(authMessage(error));
  if (data.user) await ensureProfile(data.user);
  const profile = await fetchProfile();
  return {
    ...sessionPayload(data.session!),
    name: profile?.name ?? variables.name ?? "",
    phone: profile?.phone ?? "",
    phoneIsVerified: false,
    emailIsVerified: Boolean(data.user?.email_confirmed_at),
    picture: null,
    addresses: [],
    isNewUser: false,
    userTypeId: null,
  };
}

export async function createUser(variables: {
  email?: string;
  password?: string;
  name?: string;
  phone?: string;
}) {
  const db = bouffDb();
  if (!variables.email || !variables.password) {
    throw new Error("E-mail et mot de passe requis.");
  }
  const { data, error } = await db.auth.signUp({
    email: variables.email.trim().toLowerCase(),
    password: variables.password,
    options: {
      data: { full_name: variables.name ?? "", phone: variables.phone ?? "" },
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
    },
  });
  if (error) throw new Error(authMessage(error));
  // Un e-mail déjà inscrit et confirmé revient sans identité : ce n'est pas un nouveau compte.
  if (!data.session && data.user && (data.user.identities ?? []).length === 0) {
    throw new Error("Un compte existe déjà avec cet e-mail. Connectez-vous.");
  }

  if (data.session) {
    await db.from("profiles").upsert({
      id: data.session.user.id,
      full_name: variables.name ?? null,
      phone: variables.phone ?? null,
    });
    await db
      .from("user_roles")
      .upsert(
        { user_id: data.session.user.id, role: "client" },
        { onConflict: "user_id,role,restaurant_id" },
      );
    return {
      ...sessionPayload(data.session),
      name: variables.name ?? "",
      phone: variables.phone ?? "",
      phoneIsVerified: false,
      emailIsVerified: Boolean(data.user?.email_confirmed_at),
      picture: null,
      isNewUser: true,
      userTypeId: null,
    };
  }

  // Confirmation d'e-mail activée : pas encore de session.
  return {
    userId: data.user?.id ?? "",
    token: "",
    tokenExpiration: "0",
    name: variables.name ?? "",
    phone: variables.phone ?? "",
    phoneIsVerified: false,
    emailIsVerified: false,
    picture: null,
    isNewUser: true,
    userTypeId: null,
  };
}

export async function fetchProfile() {
  const db = bouffDb();
  const { data: auth } = await db.auth.getUser();
  const user = auth.user;
  if (!user) return null;
  const { data: profile } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  return {
    _id: user.id,
    name: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    email: user.email ?? "",
    emailIsVerified: Boolean(user.email_confirmed_at),
    phoneIsVerified: false,
    notificationToken: null,
    userType: "default",
    isActive: true,
    isOrderNotification: true,
    isOfferNotification: true,
    addresses: [],
    favourite: [],
    stripe_plan_id: null,
  };
}

export async function updateUser(variables: {
  name?: string;
  phone?: string | null;
}) {
  const db = bouffDb();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) throw new Error("Connexion requise.");
  await db.from("profiles").upsert({
    id: auth.user.id,
    full_name: variables.name ?? null,
    phone: variables.phone ?? null,
  });
  return {
    _id: auth.user.id,
    name: variables.name ?? "",
    phone: variables.phone ?? "",
    phoneIsVerified: false,
    emailIsVerified: Boolean(auth.user.email_confirmed_at),
  };
}

export async function forgotPassword(email: string) {
  const db = bouffDb();
  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/auth/reset` : undefined;
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new Error(error.message);
  return { result: true };
}

export async function resetPassword(password: string) {
  const db = bouffDb();
  const { error } = await db.auth.updateUser({ password });
  if (error) throw new Error(error.message);
  return { result: true };
}

export async function signOut() {
  await bouffDb().auth.signOut();
}

/** Renvoie un objet (compte existant) ou null (nouveau client). */
export async function emailExists(email: string) {
  if (!email) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (bouffDb() as any).rpc("email_exists", { p_email: email });
  if (error) throw new Error(error.message);
  return data ? { _id: email } : null;
}
