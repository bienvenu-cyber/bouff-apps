import { bouffDb } from "./supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RESTAURANT_SLUG, MEDIA_BASE_URL } from "./config";

/** Les photos stockées en chemin relatif (« /bouff/menu/x.jpg ») sont servies par le site client. */
export function mediaUrl(u?: string | null): string | null {
  if (!u) return null;
  if (/^https?:\/\//i.test(u)) return u;
  return `${MEDIA_BASE_URL}${u.startsWith("/") ? u : `/${u}`}`;
}

export interface BouffOption {
  id: string;
  title: string;
  description: string | null;
  price: number;
  isAvailable: boolean;
}

export interface BouffOptionGroup {
  id: string;
  title: string;
  description: string | null;
  quantityMinimum: number;
  quantityMaximum: number;
  appliesToKind: string | null;
  options: BouffOption[];
}

export interface BouffVariant {
  id: string;
  title: string;
  kind: string;
  price: number;
  regularPrice: number;
  isDefault: boolean;
  isOutOfStock: boolean;
}

export interface BouffItem {
  id: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  image: string | null;
  isOutOfStock: boolean;
  isFeatured: boolean;
  offerLabel?: string | null;
  availableWeekday: number | null;
  /** Nom du combo du menu papier (« Nos combos ») ; null = pas un combo du menu. */
  comboLabel: string | null;
  comboRank: number;
  variations: BouffVariant[];
  optionGroups: BouffOptionGroup[];
}

export interface BouffCategory {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  items: BouffItem[];
}

export interface BouffZone {
  id: string;
  name: string;
  fee: number;
  cityId: string;
}

export interface BouffCity {
  id: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface BouffMenu {
  restaurant: {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    description: string | null;
    logo: string | null;
    cover: string | null;
    brandColor: string;
    phone: string | null;
    whatsapp: string | null;
    googleReviewUrl?: string | null;
    address: string | null;
    city: string;
    opensAt: string | null;
    closesAt: string | null;
    acceptsTakeaway: boolean;
    acceptsDelivery: boolean;
  };
  categories: BouffCategory[];
  items: BouffItem[];
  zones: BouffZone[];
  cities: BouffCity[];
}

/*
 * Cache du menu (scalabilité) :
 * - en mémoire : tous les écrans partagent UNE seule lecture, pendant 2 min ;
 * - sur le téléphone : la dernière carte s'affiche tout de suite au démarrage,
 *   puis elle est rafraîchie en arrière-plan (jusqu'à 24 h hors ligne).
 */
let cache: { at: number; menu: BouffMenu } | null = null;
let inflight: Promise<BouffMenu> | null = null;
const TTL_MS = 2 * 60_000;
const PERSIST_KEY = "bouff/menu-cache-v3";
const PERSIST_MAX_AGE_MS = 24 * 60 * 60_000;
const FRESH_WAIT_MS = 2_500;
let persistedLoaded = false;

function effectivePrice(v: any): number {
  const promo = Number(v.promo_price_fcfa);
  const ends = v.promo_ends_at ? Date.parse(v.promo_ends_at) : null;
  if (promo > 0 && promo < v.price_fcfa && (ends === null || ends > Date.now())) return promo;
  return v.price_fcfa;
}

export function invalidateMenu() {
  cache = null;
}

async function readPersisted(): Promise<{ at: number; menu: BouffMenu } | null> {
  if (persistedLoaded) return null;
  persistedLoaded = true;
  try {
    const raw = await AsyncStorage.getItem(PERSIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.menu || Date.now() - parsed.at > PERSIST_MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function loadMenu(force = false): Promise<BouffMenu> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.menu;
  if (!force && inflight) return inflight;

  if (!force && !cache) {
    const persisted = await readPersisted();
    if (persisted) {
      // Prix à jour d'abord : la carte gardée ne sert que si le réseau tarde
      // (elle est alors rafraîchie en arrière-plan).
      const fresh = fetchMenu();
      fresh.catch(() => {});
      const quick = await Promise.race([
        fresh.catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), FRESH_WAIT_MS)),
      ]);
      if (quick) return quick;
      if (!cache) cache = { at: 0, menu: persisted.menu };
      return cache.menu;
    }
  }
  if (!force && cache && !inflight) {
    // Cache expiré : on sert l'ancienne carte et on rafraîchit sans bloquer l'écran.
    void fetchMenu().catch(() => {});
    return cache.menu;
  }
  return fetchMenu();
}

async function fetchMenu(): Promise<BouffMenu> {
  if (inflight) return inflight;

  inflight = (async () => {
    const db = bouffDb();
    const { data: restaurant, error: restError } = await db
      .from("restaurants")
      .select("*")
      .eq("slug", RESTAURANT_SLUG)
      .maybeSingle();
    if (restError) throw restError;
    if (!restaurant) throw new Error("Restaurant BOUFF introuvable.");

    const [categories, items, zones, cities] = await Promise.all([
      db
        .from("categories")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .order("sort_order"),
      db
        .from("menu_items")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .order("sort_order"),
      db
        .from("delivery_zones")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .order("sort_order"),
      db.from("cities").select("*").order("sort_order"),
    ]);

    if (items.error) throw items.error;
    const itemIds = (items.data ?? []).map((i) => i.id);
    const safeIds = itemIds.length ? itemIds : ["00000000-0000-0000-0000-000000000000"];
    const variants = await db
      .from("item_variants")
      .select("*")
      .in("menu_item_id", safeIds)
      .order("sort_order");
    const { data: groups } = await db
      .from("option_groups")
      .select("*")
      .in("menu_item_id", itemIds.length ? itemIds : ["00000000-0000-0000-0000-000000000000"])
      .order("sort_order");
    const groupIds = (groups ?? []).map((g) => g.id);
    const { data: options } = await db
      .from("options")
      .select("*")
      .in("group_id", groupIds.length ? groupIds : ["00000000-0000-0000-0000-000000000000"])
      .order("sort_order");

    const activeCategoryIds = new Set((categories.data ?? []).map((c) => c.id));
    const mapped: BouffItem[] = (items.data ?? [])
      .filter((item) => item.category_id !== null && activeCategoryIds.has(item.category_id))
      .map((item) => ({
      id: item.id,
      categoryId: item.category_id,
      title: item.name,
      description: item.description,
      image: mediaUrl(item.image_url),
      isOutOfStock: !item.is_available,
      isFeatured: item.is_featured,
      offerLabel: item.offer_label ?? null,
      availableWeekday: item.available_weekday,
      comboLabel: (item as any).menu_combo_label ?? null,
      comboRank: Number((item as any).menu_combo_rank ?? 999),
      variations: (variants.data ?? [])
        .filter((v) => v.menu_item_id === item.id && v.is_available)
        .map((v) => ({
          id: v.id,
          title: v.name,
          kind: v.kind,
          // BOUFF : prix promo actif -> c'est lui qui est facturé (comme côté serveur).
          price: effectivePrice(v),
          regularPrice: v.price_fcfa,
          isDefault: v.is_default,
          isOutOfStock: !v.is_available || !item.is_available,
        })),
      optionGroups: (groups ?? [])
        .filter((g) => g.menu_item_id === item.id)
        .map((g) => ({
          id: g.id,
          title: g.name,
          description: null,
          quantityMinimum: g.min_select,
          quantityMaximum: g.max_select,
          appliesToKind: g.applies_to_kind,
          options: (options ?? [])
            .filter((o) => o.group_id === g.id)
            .map((o) => ({
              id: o.id,
              title: o.name,
              description: null,
              price: o.price_delta_fcfa,
              isAvailable: o.is_available,
            })),
        })),
    }));

    const menu: BouffMenu = {
      restaurant: {
        id: restaurant.id,
        slug: restaurant.slug,
        name: restaurant.name,
        tagline: restaurant.tagline,
        description: restaurant.description,
        logo: mediaUrl(restaurant.logo_url),
        cover: mediaUrl(restaurant.cover_url),
        brandColor: restaurant.brand_color,
        phone: restaurant.phone,
        whatsapp: restaurant.whatsapp_number,
        googleReviewUrl: restaurant.google_review_url ?? null,
        address: restaurant.address,
        city: restaurant.city,
        opensAt: restaurant.opens_at,
        closesAt: restaurant.closes_at,
        acceptsTakeaway: restaurant.accepts_takeaway,
        acceptsDelivery: restaurant.accepts_delivery,
      },
      categories: (categories.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        image: mediaUrl(c.image_url),
        items: mapped.filter((i) => i.categoryId === c.id && isVisible(i)),
      })),
      items: mapped.filter(isVisible),
      zones: (zones.data ?? []).map((z) => ({
        id: z.id,
        name: z.name,
        fee: z.fee_fcfa,
        cityId: z.city_id,
      })),
      cities: (cities.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        isDefault: c.is_default,
        isActive: c.is_active,
      })),
    };

    cache = { at: Date.now(), menu };
    inflight = null;
    AsyncStorage.setItem(PERSIST_KEY, JSON.stringify(cache)).catch(() => {});
    return menu;
  })();

  try {
    return await inflight;
  } catch (error) {
    inflight = null;
    throw error;
  }
}

// Le jour compte à l'heure du Bénin (UTC+1, sans changement d'heure), pas à celle de l'appareil.
export function beninWeekday(now: number = Date.now()): number {
  return new Date(now + 3_600_000).getUTCDay();
}

// Un article programmé un jour précis (« Le Repas du Monde ») n'apparaît que ce jour-là.
function isVisible(item: BouffItem): boolean {
  if (item.availableWeekday === null || item.availableWeekday === undefined)
    return true;
  return beninWeekday() === item.availableWeekday;
}

export function findItem(menu: BouffMenu, id: string): BouffItem | undefined {
  return menu.items.find((i) => i.id === id);
}

export function findVariant(
  menu: BouffMenu,
  variantId: string,
): { item: BouffItem; variant: BouffVariant } | undefined {
  for (const item of menu.items) {
    const variant = item.variations.find((v) => v.id === variantId);
    if (variant) return { item, variant };
  }
  return undefined;
}

export function optionById(menu: BouffMenu, optionId: string) {
  for (const item of menu.items) {
    for (const group of item.optionGroups) {
      const option = group.options.find((o) => o.id === optionId);
      if (option) return { item, group, option };
    }
  }
  return undefined;
}
