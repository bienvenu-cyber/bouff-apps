import { bouffStorage } from "./storage";
import { bouffDb } from "./supabase";
import { GUEST_STORAGE_KEY, MEDIA_BASE_URL } from "./config";

export interface GuestIdentity {
  name: string;
  phone: string;
}

export function getGuest(): GuestIdentity | null {
  if (false) return null;
  try {
    const raw = bouffStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GuestIdentity) : null;
  } catch {
    return null;
  }
}

export function setGuest(identity: GuestIdentity) {
  if (false) return;
  bouffStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(identity));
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
export const EMAIL_NOT_CONFIRMED = "E-mail pas encore confirmé. Ouvrez le lien reçu par e-mail.";

export function authMessage(error: { message?: string; code?: string } | null | undefined): string {
  const code = error?.code ?? "";
  const raw = (error?.message ?? "").toLowerCase();
  if (code === "email_not_confirmed" || raw.includes("email not confirmed")) return EMAIL_NOT_CONFIRMED;
  if (code === "invalid_credentials" || raw.includes("invalid login credentials"))
    return "E-mail ou mot de passe incorrect.";
  if (code === "user_already_exists" || raw.includes("already registered"))
    return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
  if (code === "over_email_send_rate_limit" || raw.includes("rate limit") || raw.includes("security purposes"))
    return "Trop de demandes. Patientez une minute puis réessayez.";
  if (code === "weak_password" || raw.includes("password should"))
    return "Mot de passe trop faible : 8 caractères minimum, avec une lettre et un chiffre.";
  if (code === "provider_disabled" || raw.includes("provider is not enabled") || raw.includes("unsupported provider"))
    return "Cette connexion n'est pas encore activée. Utilisez votre e-mail.";
  if (raw.includes("network") || raw.includes("fetch")) return "Pas de connexion internet. Réessayez.";
  return error?.message || "Une erreur est survenue. Réessayez.";
}

// À la première connexion (après confirmation de l'e-mail ou via Google), le
// compte n'a pas encore de fiche client : on la crée à partir de l'inscription.
async function ensureProfile(user: {
  id: string;
  user_metadata?: Record<string, unknown> | null;
}) {
  const db = bouffDb();
  try {
    const { data: existing } = await db
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();
    if (!existing) {
      const meta = user.user_metadata ?? {};
      const name = String(meta["full_name"] ?? meta["name"] ?? "").trim();
      const phone = String(meta["phone"] ?? "").trim();
      await db.from("profiles").upsert({
        id: user.id,
        full_name: name || null,
        phone: phone || null,
      });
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
  idToken?: string;
}) {
  const db = bouffDb();
  let data;
  if (variables.type === "google") {
    if (!variables.idToken) throw new Error("La connexion Google n'a pas abouti. Réessayez.");
    const res = await db.auth.signInWithIdToken({
      provider: "google",
      token: variables.idToken,
    });
    if (res.error) throw new Error(authMessage(res.error));
    data = res.data;
  } else if (variables.type === "apple") {
    throw new Error("Cette connexion n'est pas encore activée. Utilisez votre e-mail.");
  } else {
    if (!variables.email || !variables.password) {
      throw new Error("E-mail et mot de passe requis.");
    }
    const res = await db.auth.signInWithPassword({
      email: variables.email.trim().toLowerCase(),
      password: variables.password,
    });
    if (res.error) throw new Error(authMessage(res.error));
    data = res.data;
  }
  if (!data.session || !data.user) throw new Error("La connexion n'a pas abouti. Réessayez.");
  await ensureProfile(data.user);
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

// Renvoie l'e-mail de confirmation d'inscription (vrai envoi, limité par le service).
export async function resendConfirmation(email?: string) {
  if (!email) throw new Error("E-mail requis.");
  const { error } = await bouffDb().auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
  });
  if (error) throw new Error(authMessage(error));
  return { result: true };
}

export async function forgotPassword(email: string) {
  const db = bouffDb();
  // Le lien de l'e-mail ouvre la page du site où l'on choisit le nouveau mot de passe.
  const redirectTo = `${MEDIA_BASE_URL}/auth/reset`;
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new Error(authMessage(error));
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
