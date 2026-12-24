import { ApolloLink, Observable, type Operation } from "@apollo/client";
import type { DocumentNode, OperationDefinitionNode } from "graphql";
import { ADDRESSES_STORAGE_KEY, CURRENCY, CURRENCY_SYMBOL } from "./config";
import { bouffDb, currentUserId } from "./supabase";
import { bouffStorage } from "./storage";
import { subscribeGuestOrders } from "./notifications";
// @ts-ignore — module JavaScript de l'app d'origine
import { subscribeToSessionInvalidation } from "../utils/session";
import {
  findItem,
  loadMenu,
  type BouffItem,
  type BouffMenu,
} from "./catalog";
import {
  clearCart,
  getCartLines,
  priceCart,
  removeLine,
  resolveZoneId,
  setLineQuantity,
  setSelectedZoneId,
  upsertLine,
} from "./cart";
import * as auth from "./auth";
import * as orders from "./orders";
import * as engagement from "./engagement";
import { Platform } from "react-native";

/* ------------------------------------------------------------------ */
/* Mise au format attendu par les écrans                               */
/* ------------------------------------------------------------------ */

const noDeal = null;
let favSet: Set<string> = new Set();

function variations(item: BouffItem) {
  return item.variations.map((v) => ({
    id: v.id,
    _id: v.id,
    title: v.title,
    // Prix normal affiché + réduction (prix promo) quand une promo est active.
    price: v.regularPrice ?? v.price,
    discounted: v.regularPrice > v.price ? v.price : null,
    isOutOfStock: v.isOutOfStock,
    outofstock: v.isOutOfStock,
    cartQuantity: 0,
    isSelected: v.isDefault,
    actualUnitPrice: v.regularPrice ?? v.price,
    discountedUnitPrice: v.price,
    deal:
      v.regularPrice > v.price
        ? { id: `promo-${v.id}`, discountType: "FIXED", discountValue: v.regularPrice - v.price, isActive: true }
        : noDeal,
    addons: item.optionGroups
      .filter((g) => !g.appliesToKind || g.appliesToKind === v.kind)
      .map((g) => ({
        id: g.id,
        _id: g.id,
        title: g.title,
        description: g.description,
        isSelected: false,
        quantityMinimum: g.quantityMinimum,
        quantityMaximum: g.quantityMaximum,
        isActive: true,
        options: g.options
          .filter((o) => o.isAvailable)
          .map((o) => ({
            id: o.id,
            _id: o.id,
            title: o.title,
            description: o.description,
            price: o.price,
            isSelected: false,
            isActive: true,
          })),
      })),
  }));
}

// « Nos combos » : seulement les plats marqués comme combos du menu, avec une formule combo en vente.
export function menuCombos<T extends Pick<BouffItem, "comboLabel" | "comboRank" | "variations">>(items: T[]): T[] {
  return items
    .filter((i) => !!i.comboLabel && i.variations.some((x) => x.kind === "combo" && !x.isOutOfStock))
    .sort((a, b) => a.comboRank - b.comboRank);
}

// Fiche combo : seule la formule combo est proposée, au prix combo.
function comboItem(item: BouffItem) {
  const base = shortItem(item);
  const combo = item.variations.find((x) => x.kind === "combo");
  return {
    ...base,
    title: item.comboLabel ?? base.title,
    variations: base.variations.filter((x: any) => !combo || x.id === combo.id),
  };
}

let popularCache: { at: number; ids: string[] } | null = null;
async function popularItems(menu: BouffMenu, pool: BouffItem[], limit: number) {
  if (!popularCache || Date.now() - popularCache.at > 5 * 60 * 1000) {
    try {
      const { data } = await bouffDb().rpc("popular_menu_items", { _limit: 20 });
      popularCache = { at: Date.now(), ids: (data ?? []).map((r: any) => String(r.menu_item_id)) };
    } catch {
      popularCache = { at: Date.now(), ids: [] };
    }
  }
  const allowed = new Set(pool.map((i) => i.id));
  const out: BouffItem[] = [];
  for (const id of popularCache.ids) {
    const it = findItem(menu, id);
    if (it && allowed.has(it.id)) out.push(it);
  }
  for (const it of pool) if (it.isFeatured && !out.includes(it)) out.push(it);
  return out.slice(0, limit);
}

function shortItem(item: BouffItem) {
  return {
    id: item.id,
    _id: item.id,
    title: item.title,
    offerLabel: item.offerLabel ?? null,
    description: item.description,
    image: item.image,
    categoryId: item.categoryId,
    subCategory: null,
    isOutOfStock: item.isOutOfStock,
    isFavourite: favSet.has(item.id),
    variations: variations(item),
  };
}

function categoryPayload(menu: BouffMenu) {
  return menu.categories.map((c) => ({
    id: c.id,
    _id: c.id,
    name: c.name,
    icon: null,
    // Pas de photo de catégorie : on prend celle du premier plat.
    image: c.image ?? c.items.find((i) => i.image)?.image ?? null,
    description: c.description,
    itemCount: c.items.length,
    viewType: "grid",
    pagination: { currentPage: 1, totalPages: 1, totalItems: c.items.length, hasMore: false },
    items: c.items.map(shortItem),
  }));
}

async function cartPayload() {
  const cart = await priceCart();
  const byFood = new Map<string, any>();

  for (const line of cart.lines) {
    const entry = byFood.get(line.line.foodId) ?? {
      categoryId: line.categoryId,
      foodId: line.line.foodId,
      foodTitle: line.foodTitle,
      foodImage: line.foodImage,
      variations: [],
      actualFoodTotal: 0,
      discountedFoodTotal: 0,
      foodTotal: 0,
    };
    entry.variations.push({
      _id: line.line.lineId,
      variationId: line.line.variationId,
      variationTitle: line.variationTitle,
      unitPrice: line.unitPrice,
      quantity: line.line.quantity,
      addons: line.addons.map((a) => ({
        addonId: a.addonId,
        optionId: a.id,
        title: a.title,
        price: a.price,
      })),
      addonsTotal: line.addonsTotal,
      actualUnitPrice: line.unitPrice + line.addonsTotal,
      discountedUnitPrice: line.unitPrice + line.addonsTotal,
      actualItemTotal: line.itemTotal,
      discountedItemTotal: line.itemTotal,
      itemTotal: line.itemTotal,
      dealId: null,
      dealInfo: null,
    });
    entry.actualFoodTotal += line.itemTotal;
    entry.discountedFoodTotal += line.itemTotal;
    entry.foodTotal += line.itemTotal;
    byFood.set(line.line.foodId, entry);
  }

  return {
    success: true,
    message: null,
    actualGrandTotal: cart.subtotal,
    discountedGrandTotal: cart.subtotal,
    totalDiscount: 0,
    hasDeals: false,
    isBelowMinimumOrder: false,
    lowOrderFees: 0,
    maxOrderAmount: 0,
    minOrderAmount: 0,
    cartId: "bouff-cart",
    foods: [...byFood.values()],
  };
}

/* ------------------------------------------------------------------ */
/* Résolveurs par opération                                            */
/* ------------------------------------------------------------------ */

type Resolver = (variables: Record<string, any>) => Promise<Record<string, any>>;

const resolvers: Record<string, Resolver> = {
  /* --- configuration & vitrine --- */
  SingleVendorConfiguration: async () => {
    const menu = await loadMenu();
    return {
      configuration: {
        __typename: "Configuration",
        _id: menu.restaurant.id,
        currency: CURRENCY,
        currencySymbol: CURRENCY_SYMBOL,
        deliveryRate: 0,
        twilioEnabled: false,
        publishableKey: null,
        appAmplitudeApiKey: null,
        customerAppSentryUrl: null,
        termsAndConditions: null,
        privacyPolicy: null,
        skipMobileVerification: true,
        skipEmailVerification: true,
        costType: "fixed",
      },
    };
  },
  Configuration: async () => {
    const menu = await loadMenu();
    return {
      configuration: {
        __typename: "Configuration",
        _id: menu.restaurant.id,
        currency: CURRENCY,
        currencySymbol: CURRENCY_SYMBOL,
        deliveryRate: 0,
        twilioEnabled: false,
        webClientID: null,
        webAmplitudeApiKey: null,
        googleMapLibraries: null,
        googleColor: menu.restaurant.brandColor,
        webSentryUrl: null,
        publishableKey: null,
        clientId: null,
        skipEmailVerification: true,
        skipMobileVerification: true,
        costType: "fixed",
        firebaseKey: null,
        authDomain: null,
        projectId: null,
        storageBucket: null,
        msgSenderId: null,
        appId: null,
      },
    };
  },
  Zones: async () => {
    const menu = await loadMenu();
    return {
      zones: menu.zones.map((z) => ({
        __typename: "Zone",
        _id: z.id,
        title: z.name,
        description: null,
        location: { __typename: "Point", coordinates: [] },
        isActive: true,
      })),
    };
  },
  SingleVendorBanners: async () => ({ banners: [] }),
  GetScheduleUntilNextDayOff: async () => {
    const menu = await loadMenu();
    const hm = (t: string | null) => (t ? t.slice(0, 5) : null);
    const opens = hm(menu.restaurant.opensAt);
    const closes = hm(menu.restaurant.closesAt);
    return {
      getScheduleUntilNextDayOff: {
        __typename: "Schedule",
        openDaysString: "MON-SUN",
        openDaysTimes: opens && closes ? `${opens} – ${closes}` : null,
        saturdaySlotString: null,
      },
    };
  },
  Banners: async () => ({ banners: [] }),
  SingleVendorDiscovery: async () => {
    const menu = await loadMenu();
    const featured = menu.items.filter((i) => i.isFeatured).map(shortItem);
    const empty = { items: [], totalCount: 0, hasMore: false };
    return {
      singleVendorDiscovery: {
        catalogVersion: String(Date.now()),
        banners: [],
        categories: categoryPayload(menu),
        deals: {
          limitedTime: { items: featured, totalCount: featured.length, hasMore: false },
          weekly: empty,
          newOffers: empty,
        },
      },
    };
  },
  GetRestaurantCategoriesSingleVendor: async () => {
    const menu = await loadMenu();
    return {
      getRestaurantCategoriesSingleVendor: categoryPayload(menu).map(
        ({ items, pagination, ...rest }) => rest,
      ),
    };
  },
  GetAllCategoriesWithSubCategoriesDataSeeAllSingleVendor: async () => {
    const menu = await loadMenu();
    return {
      getAllCategoriesWithSubCategoriesDataSeeAllSingleVendor: menu.categories.map((c) => ({
        categoryId: c.id,
        categoryName: c.name,
        items: c.items.map(shortItem),
        subCategories: [],
      })),
    };
  },
  GetCategoryItemsSingleVendor: async (v) => {
    const menu = await loadMenu();
    const category = menu.categories.find((c) => c.id === v.categoryId);
    const search = (v.search ?? "").toLowerCase();
    const items = (category?.items ?? []).filter((i) =>
      search ? i.title.toLowerCase().includes(search) : true,
    );
    return {
      getCategoryItemsSingleVendor: {
        categoryId: v.categoryId,
        categoryName: category?.name ?? "",
        items: items.map(shortItem),
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: items.length,
          hasMore: false,
        },
      },
    };
  },
  GetFoodDetails: async (v) => {
    const menu = await loadMenu();
    const item = findItem(menu, String(v.foodId));
    if (!item) return { getFoodDetails: null };
    return {
      getFoodDetails: {
        ...shortItem(item),
        isPopular: item.isFeatured,
        cartQuantity: 0,
        usage: null,
        ingredients: null,
        nutritionDetail: null,
        nutritions: [],
      },
    };
  },
  GetSimilarFoods: async (v) => {
    const menu = await loadMenu();
    const item = findItem(menu, String(v.foodId));
    const items = menu.items
      .filter((i) => i.id !== v.foodId && i.categoryId === item?.categoryId)
      .map(shortItem);
    return {
      getSimilarFoods: {
        items,
        pagination: { totalItems: items.length, hasMore: false },
      },
    };
  },
  SearchSingleVendorFoods: async (v) => {
    const menu = await loadMenu();
    const search = String(v.search ?? "").toLowerCase();
    const items = menu.items
      .filter(
        (i) =>
          i.title.toLowerCase().includes(search) ||
          (i.description ?? "").toLowerCase().includes(search),
      )
      .map(shortItem);
    return {
      searchSingleVendorFoods: { items, totalCount: items.length, hasMore: false },
    };
  },
  GetLimitedTimeFoodsDeals: async () => {
    const menu = await loadMenu();
    return {
      getLimitedTimeFoodsDeals: {
        items: menu.items.filter((i) => i.isFeatured).map(shortItem),
      },
    };
  },
  GetWeeklyFoodsDeals: async () => ({ getWeeklyFoodsDeals: { items: [] } }),
  // Programmation : créneaux de 15 minutes pour aujourd'hui / demain / après-demain,
  // dans les horaires d'ouverture (qui peuvent finir après minuit), entre
  // maintenant+30 min et maintenant+2 jours (bornes appliquées côté RPC place_order).
  GetScheduleByDay: async () => {
    const menu = await loadMenu();
    const dayNames = [
      "Dimanche",
      "Lundi",
      "Mardi",
      "Mercredi",
      "Jeudi",
      "Vendredi",
      "Samedi",
    ];
    const opensAt = (menu.restaurant.opensAt ?? "10:00").slice(0, 5);
    const closesAt = (menu.restaurant.closesAt ?? "23:00").slice(0, 5);
    const crossesMidnight = closesAt <= opensAt;

    const now = new Date();
    const minTime = new Date(now.getTime() + 30 * 60_000);
    const maxTime = new Date(now.getTime() + 2 * 24 * 60 * 60_000);

    const pad = (n: number) => String(n).padStart(2, "0");
    const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const schedule = [0, 1, 2].map((offset) => {
      const dayDate = new Date(now);
      dayDate.setDate(dayDate.getDate() + offset);
      dayDate.setHours(0, 0, 0, 0);
      const dateKey = toDateKey(dayDate);

      const slots: { id: string; startTime: string; endTime: string; maxOrder: null }[] = [];
      const [oh, om] = opensAt.split(":").map(Number);
      const [ch, cm] = closesAt.split(":").map(Number);
      let cursor = new Date(dayDate);
      cursor.setHours(oh, om, 0, 0);
      const closeBoundary = new Date(dayDate);
      closeBoundary.setDate(closeBoundary.getDate() + (crossesMidnight ? 1 : 0));
      closeBoundary.setHours(ch, cm, 0, 0);

      while (cursor < closeBoundary) {
        if (cursor >= minTime && cursor <= maxTime) {
          const slotStart = `${pad(cursor.getHours())}:${pad(cursor.getMinutes())}`;
          const slotEndDate = new Date(cursor.getTime() + 15 * 60_000);
          const slotEnd = `${pad(slotEndDate.getHours())}:${pad(slotEndDate.getMinutes())}`;
          slots.push({ id: `${dateKey}-${slotStart}`, startTime: slotStart, endTime: slotEnd, maxOrder: null });
        }
        cursor = new Date(cursor.getTime() + 15 * 60_000);
      }

      return {
        date: dateKey,
        day: dayNames[dayDate.getDay()],
        dayId: offset,
        timings: slots.length ? [{ id: `${offset}`, times: slots }] : [],
      };
    });

    return { getScheduleByDay: schedule };
  },

  /* --- panier --- */
  GetUserCart: async () => ({ getUserCart: await cartPayload() }),
  UserCartData: async (v) => {
    const foods = v.input?.food ?? [];
    for (const food of foods) {
      const variation = food.variation ?? {};
      const optionIds: string[] = (variation.addons ?? []).flatMap(
        (addon: any) => addon.options ?? [],
      );
      const lines = getCartLines();
      const existing = lines.find(
        (l) =>
          l.foodId === food._id &&
          l.variationId === variation._id &&
          [...l.optionIds].sort().join("-") === [...optionIds].sort().join("-"),
      );
      const count = Number(variation.count ?? 1);
      if (existing) setLineQuantity(existing.lineId, count);
      else
        upsertLine({
          foodId: food._id,
          variationId: variation._id,
          quantity: count,
          optionIds,
        });
    }
    return { userCartData: await cartPayload() };
  },
  UpdateUserCartCount: async (v) => {
    const input = v.input ?? {};
    const count = Number(input.count ?? 0);
    if (input.action === "delete" || count <= 0) removeLine(input.variation_id);
    else setLineQuantity(input.variation_id, count);
    const cart = await priceCart();
    const line = cart.lines.find((l) => l.line.lineId === input.variation_id);
    return {
      updateUserCartCount: {
        success: true,
        message: null,
        quantity: line?.line.quantity ?? 0,
        itemTotal: line?.itemTotal ?? 0,
        foodTotal: line?.itemTotal ?? 0,
        grandTotal: cart.subtotal,
        isBelowMinimumOrder: false,
      },
    };
  },
  ClearCart: async () => {
    clearCart();
    return { clearCart: { success: true, message: null } };
  },
  CalculateCheckout: async (v) => ({ calculateCheckout: await orders.checkout(v) }),

  /* --- commandes --- */
  SingleVendorPlaceOrder: async (v) => ({ placeOrder: await orders.placeOrder(v) }),
  SingleVendorActiveOrders: async (v) => ({
    getUsersActiveOrders: await orders.activeOrders(v.limit, v.page),
  }),
  SingleVendorPastOrders: async (v) => ({
    getUsersPastOrders: await orders.pastOrders(v.limit, v.page),
  }),
  SingleVendorRecentActiveOrder: async () => ({
    recentActiveOrder: await orders.recentActiveOrder(),
  }),
  SingleVendorOrderDetailsPage: async (v) => ({
    orderDetailsPage: await orders.orderDetails(String(v.orderId)),
  }),
  AbortOrder: async (v) => ({ abortOrder: await orders.cancelOrder(String(v.id)) }),
  SingleVendorOrderTracking: async (v) => ({
    orderTracking: await orders.trackOrder(String(v.id)),
  }),

  /* --- avis client --- */
  ReviewOrder: async (v) => ({ reviewOrder: await orders.submitReview(v) }),

  /* --- chat avec le livreur --- */
  Chat: async (v) => ({ chat: await orders.listMessages(String(v.order)) }),
  SendChatMessage: async (v) => ({
    sendChatMessage: await orders.sendMessage(
      String(v.orderId),
      String(v.messageInput?.message ?? ""),
    ),
  }),

  /* --- compte client --- */
  UpdateUser: async (v) => ({ updateUser: await auth.updateUser(v) }),
  PhoneExistSingleVendor: async () => ({ phoneExist: null }),
  PhoneExist: async () => ({ phoneExist: null }),
  ForgotPassword: async (v) => ({ forgotPassword: await auth.forgotPassword(v.email) }),
  ResetPassword: async (v) => ({ resetPassword: await auth.resetPassword(v.password) }),
  SendOtpToEmail: async (v) => ({ sendOtpToEmail: await auth.resendConfirmation(v.email) }),
  SendOtpToPhoneNumber: async () => ({ sendOtpToPhoneNumber: { result: true } }),
  VerifyOtp: async () => ({ verifyOtp: { result: true } }),

  /* --- non utilisé chez BOUFF pour l'instant --- */
  MetricsGeneral: async () => ({ metricsGeneral: null }),
  GetFavoriteFoodsSingleVendor: async (v) => {
    const menu = await loadMenu();
    const ids = [...(await engagement.favoriteIds())];
    const skip = Number(v.skip ?? 0);
    const limit = Number(v.limit ?? 50);
    const data = ids
      .map((id) => findItem(menu, id))
      .filter(Boolean)
      .slice(skip, skip + limit)
      .map((item: any) => ({
        ...shortItem(item),
        isFavourite: true,
        isActive: true,
        createdAt: null,
        updatedAt: null,
      }));
    return { getFavoriteFoodsSingleVendor: { success: true, message: null, data } };
  },
  ToggleFavoriteFoodSingleVendor: async (v) => {
    const id = String(v.toggleFavoriteFoodSingleVendorId ?? v.id ?? "");
    const r = await engagement.toggleFavorite(id);
    favSet = await engagement.favoriteIds();
    return { toggleFavoriteFoodSingleVendor: r };
  },
  SingleVendorVouchers: async () => ({
    couponsbyRestaurant: (await engagement.publicCoupons()).map((c) => ({
      _id: c.code,
      title: c.title,
      discount: c.value,
      enabled: true,
      couponType: c.kind === "percent" ? "percentage" : "flat",
    })),
  }),
  GetAllUserCredits: async () => ({
    getAllUserCredits: { credits: (await engagement.myRewards()).wallet_fcfa },
  }),
  GetUserCreditsHistory: async () => {
    const r = await engagement.myRewards();
    const uid = await currentUserId();
    const labels: Record<string, string> = {
      loyalty: "Fidélité",
      refund: "Remboursement",
      admin: "Cadeau BOUFF",
      used: "Utilisé sur une commande",
      reversal: "Commande annulée, rendu",
      referral: "Parrainage",
      welcome: "Bienvenue",
      milestone: "Palier fidélité",
    };
    return {
      getUserCreditsHistory: r.history
        .filter((h) => h.kind === "wallet")
        .map((h) => ({
          _id: h.id,
          amount: h.amount,
          orderId: h.order_number,
          recordType: h.note || labels[h.reason] || "Crédit",
          createdAt: h.created_at,
          updatedAt: h.created_at,
          userId: { _id: uid, name: null, email: null },
        })),
    };
  },
  GetMyFreeDeliveries: async () => ({
    getMyFreeDeliveries: (await engagement.myRewards()).free_deliveries,
  }),
  GetAllSubscriptionPlans: async () => ({ getAllSubscriptionPlans: { plans: [] } }),
  GetMyReferralCode: async () => ({
    getMyReferralCode: (await engagement.myRewards()).referral_code,
  }),
  CheckReferralCodeExists: async (v) => ({
    checkReferralCodeExists: await engagement.checkReferralCode(String(v.referralCode ?? "")),
  }),
  ApplyReferralCode: async (v) => ({
    applyReferralCode: await engagement.applyReferralCode(String(v.code ?? "")),
  }),

  /* ================================================================ */
  /* App mobile client (mode restaurant unique)                        */
  /* ================================================================ */

  SingleVendorDealSection: async (v) => {
    const menu = await loadMenu();
    const section = String(v.section ?? "").toUpperCase();
    const available = menu.items.filter((i) => !i.isOutOfStock);
    let list: BouffItem[] = [];
    if (section === "POPULAR") {
      // BOUFF : « Les plus commandés » = ventes réelles des 30 derniers jours,
      // complétées par les plats mis en avant tant qu'il y a peu de commandes.
      list = await popularItems(menu, available, 10);
    } else if (section === "COMBOS") {
      // Uniquement les combos du menu papier, dans l'ordre du menu.
      list = menuCombos(available);
    } else if (section === "LIMITED_TIME") {
      // Promos : seulement les plats qui ont au moins une formule en prix promo actif.
      list = available.filter((i) => i.variations.some((x) => x.regularPrice > x.price));
    }
    // WEEKLY / NEW_OFFERS : pas utilisées par BOUFF -> vides, donc masquées.
    const skip = Number(v.skip ?? 0);
    const limit = Number(v.limit ?? 20);
    const items = list.slice(skip, skip + limit).map((i) =>
      section === "COMBOS" ? comboItem(i) : shortItem(i),
    );
    return {
      singleVendorDeals: {
        items,
        totalCount: list.length,
        hasMore: skip + limit < list.length,
      },
    };
  },
  GetRecommendedFoods: async (v) => {
    // BOUFF : recommandations du panier = ce qui manque pour compléter le repas.
    // 1) une boisson si le panier n'en a pas, 2) des frites si aucune,
    // 3) puis les plus commandés. Jamais un plat déjà dans le panier.
    const menu = await loadMenu();
    const inCart = new Set(getCartLines().map((l) => String(l.foodId)));
    if (v.foodId) inCart.add(String(v.foodId));
    const available = menu.items.filter((i) => !i.isOutOfStock && !inCart.has(i.id));
    const catName = (i: BouffItem) =>
      (menu.categories.find((c) => c.id === i.categoryId)?.name ?? "").toLowerCase();
    const cartItems = menu.items.filter((i) => inCart.has(i.id));
    const hasDrink = cartItems.some((i) => catName(i).includes("boisson"));
    const hasFries =
      cartItems.some((i) => catName(i).includes("frite")) ||
      getCartLines().some((l) => {
        const it = findItem(menu, String(l.foodId));
        const k = it?.variations.find((x) => x.id === l.variationId)?.kind;
        return k === "fries" || k === "combo";
      });
    const picks: BouffItem[] = [];
    const add = (arr: BouffItem[]) => {
      for (const i of arr) if (!picks.some((p) => p.id === i.id)) picks.push(i);
    };
    if (!hasDrink) add(available.filter((i) => catName(i).includes("boisson")).slice(0, 3));
    if (!hasFries) add(available.filter((i) => catName(i).includes("frite")).slice(0, 2));
    add(await popularItems(menu, available, 6));
    const items = picks.slice(0, Number(v.limit ?? 8)).map(shortItem);
    return {
      getRecommendedFoods: {
        items,
        pagination: { totalItems: items.length, hasMore: false },
      },
    };
  },
  EditSingleVendorCartItem: async (v) => {
    const input = v.input ?? {};
    const optionIds: string[] = (input.addons ?? []).flatMap(
      (addon: any) => addon.options ?? [],
    );
    if (input.cartItemId) removeLine(String(input.cartItemId));
    upsertLine({
      foodId: input.foodId,
      variationId: input.variationId,
      quantity: Math.max(1, Number(input.quantity ?? 1)),
      optionIds,
      note: input.specialInstructions || null,
    });
    return { editSingleVendorCartItem: await cartPayload() };
  },

  /* --- commandes (noms utilisés par l'app mobile) --- */
  PlaceOrder: async (v) => {
    const addr = v.address ?? {};
    const text = [addr.deliveryAddress, addr.details]
      .filter((s, i, all) => s && all.indexOf(s) === i)
      .join(" — ");
    const lat = Number(addr.latitude);
    const lng = Number(addr.longitude);
    const menu = await loadMenu();
    return {
      placeOrder: await orders.placeOrder({
        ...v,
        address: { deliveryAddress: text || null },
        zoneId: v.isPickedUp ? null : resolveZoneId(menu, text),
        location:
          Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)
            ? { lat, lng }
            : null,
      }),
    };
  },
  GetUsersActiveOrders: async (v) => ({
    getUsersActiveOrders: await orders.activeOrders(v.limit, v.page),
  }),
  GetUsersPastOrders: async (v) => ({
    getUsersPastOrders: await orders.pastOrders(v.limit, v.page),
  }),
  OrderDetailsPage: async (v) => ({
    orderDetailsPage: await orders.orderDetails(String(v.orderId)),
  }),
  RecentActiveOrder: async () => ({
    recentActiveOrder: await orders.recentActiveOrder(),
  }),

  /* --- compte --- */
  SingleVendorProfile: async () => ({ profile: await profileWithAddresses() }),
  Profile: async () => ({ profile: await profileWithAddresses() }),
  LoginSingleVendor: async (v) => ({ login: withAppToken(await auth.login(v)) }),
  Login: async (v) => ({ login: withAppToken(await auth.login(v)) }),
  CreateUser: async (v) => ({ createUser: withAppToken(await auth.createUser(v)) }),
  EmailExistSingleVendor: async (v) => ({ emailExist: await emailExists(v.email) }),
  EmailExist: async (v) => ({ emailExist: await emailExists(v.email) }),
  ChangePassword: async (v) => {
    const { data } = await bouffDb().auth.getUser();
    const email = data.user?.email;
    if (!email) throw new Error("Connexion requise.");
    const check = await bouffDb().auth.signInWithPassword({
      email,
      password: String(v.oldPassword ?? ""),
    });
    if (check.error) throw new Error("Ancien mot de passe incorrect.");
    await auth.resetPassword(String(v.newPassword ?? ""));
    return { changePassword: true };
  },

  /* --- adresses (gardées sur le téléphone du client) --- */
  CreateAddress: async (v) => {
    const list = await readAddresses();
    const input = v.addressInput ?? {};
    const address = {
      ...normalizeAddress(input),
      _id: `adr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      selected: true,
    };
    const next = [address, ...list.map((a) => ({ ...a, selected: false }))];
    await writeAddresses(next);
    await selectZoneFor(address);
    return { createAddress: await addressesPayload() };
  },
  EditAddress: async (v) => {
    const input = v.addressInput ?? {};
    const list = await readAddresses();
    const next = list.map((a) =>
      a._id === input._id ? { ...a, ...normalizeAddress(input), _id: a._id } : a,
    );
    await writeAddresses(next);
    const edited = next.find((a) => a._id === input._id);
    if (edited?.selected) await selectZoneFor(edited);
    return { editAddress: await addressesPayload() };
  },
  Deactivate: async (v) => {
    const { error } = await bouffDb().rpc("request_account_deletion", {
      p_contact: v.email ?? "",
      p_reason: "Demande depuis l'appli",
    });
    if (error) throw new Error(error.message);
    return { Deactivate: { isActive: false } };
  },
  DeleteAddress: async (v) => {
    await writeAddresses((await readAddresses()).filter((a) => a._id !== v.id));
    return { deleteAddress: await addressesPayload() };
  },
  DeleteBulkAddresses: async (v) => {
    const ids = new Set<string>(v.ids ?? []);
    await writeAddresses((await readAddresses()).filter((a) => !ids.has(a._id)));
    return { deleteBulkAddresses: await addressesPayload() };
  },
  SelectAddress: async (v) => {
    const next = (await readAddresses()).map((a) => ({ ...a, selected: a._id === v.id }));
    await writeAddresses(next);
    const chosen = next.find((a) => a.selected);
    if (chosen) await selectZoneFor(chosen);
    return { selectAddress: await addressesPayload() };
  },

  /* --- sans objet chez BOUFF pour l'instant --- */
  GetFavoriteFoodsStatus: async (v) => ({
    getFavoriteFoodsStatus: {
      success: true,
      message: null,
      isFavorite: await engagement.isFavorite(String(v.foodId ?? "")),
    },
  }),
  Coupon: async (v) => {
    const cart = await priceCart();
    const q = await engagement.checkCoupon(String(v.coupon ?? ""), cart.subtotal);
    if (q.valid) engagement.rememberCoupon(q.code ?? null);
    return {
      coupon: {
        success: q.valid,
        message: q.message,
        coupon: q.valid
          ? { _id: q.code, title: q.title, discount: q.value, enabled: true }
          : null,
      },
    };
  },
  PushToken: async (v) => pushTokenPayload("pushToken", v.token),
  PushSingleVendorNotificationToken: async (v) => pushTokenPayload("pushToken", v.token),
  UpdateNotificationStatus: async (v) => {
    const prefs = await engagement.setPushPrefs(
      Boolean(v.orderNotification),
      Boolean(v.offerNotification),
    );
    const uid = await currentUserId();
    return {
      updateNotificationStatus: {
        _id: uid,
        notificationToken: engagement.storedPushToken(),
        isOrderNotification: prefs.order,
        isOfferNotification: prefs.offer,
      },
    };
  },
};

/* ------------------------------------------------------------------ */
/* Aides pour l'app mobile                                             */
/* ------------------------------------------------------------------ */

async function pushTokenPayload(field: string, token?: string) {
  await engagement.registerPushToken(token, Platform.OS);
  return { [field]: { _id: await currentUserId(), notificationToken: token ?? null } };
}

async function emailExists(email?: string) {
  if (!email) return null;
  const { data, error } = await bouffDb().rpc("email_exists", { p_email: email });
  if (error) throw new Error(error.message);
  return data ? { _id: email } : null;
}

// L'app mobile garde un jeton local pour savoir que le client est connecté.
// La vraie session (renouvelée automatiquement) reste celle de la base BOUFF.
function base64Url(value: string) {
  return btoa(unescape(encodeURIComponent(value)))
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function withAppToken<T extends { token?: string; userId?: string }>(payload: T): T {
  if (!payload?.token) return payload;
  const exp = Math.floor(Date.now() / 1000) + 60 * 24 * 3600;
  const token = [
    base64Url(JSON.stringify({ alg: "none", typ: "JWT" })),
    base64Url(JSON.stringify({ sub: payload.userId, exp, iss: "bouff" })),
    "bouff",
  ].join(".");
  return { ...payload, token, tokenExpiration: String(exp * 1000) };
}

interface StoredAddress {
  _id: string;
  label: string;
  deliveryAddress: string;
  details: string | null;
  latitude: number | null;
  longitude: number | null;
  selected: boolean;
}

async function addressesKey() {
  const uid = await currentUserId();
  return uid ? `${ADDRESSES_STORAGE_KEY}/${uid}` : null;
}

function readLocalAddresses(key: string): StoredAddress[] {
  try {
    const parsed = JSON.parse(bouffStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Les adresses suivent le compte : le téléphone garde une copie pour l'affichage
// immédiat et le hors-ligne, le compte fait foi dès qu'il a répondu une fois.
const addressesSynced = new Set<string>();
const pendingAddressPush = new Set<string>();

async function pushAddresses(list: StoredAddress[]) {
  const { error } = await bouffDb().rpc("customer_addresses_replace", {
    p_addresses: list.slice(0, 20),
  });
  if (error) throw new Error(error.message);
}

async function pullAddresses(key: string): Promise<void> {
  if (addressesSynced.has(key)) return;
  const { data, error } = await bouffDb()
    .from("customer_addresses")
    .select("client_id,label,delivery_address,details,latitude,longitude,selected")
    .order("position", { ascending: true })
    .limit(20);
  if (error) return; // hors ligne : on réessaiera à la prochaine lecture
  addressesSynced.add(key);
  const local = readLocalAddresses(key);
  if ((data ?? []).length === 0) {
    // Premier passage : on remonte les adresses déjà saisies sur ce téléphone.
    if (local.length > 0) {
      await pushAddresses(local).catch(() => addressesSynced.delete(key));
    }
    return;
  }
  const remote: StoredAddress[] = (data ?? []).map((r: any) => ({
    _id: r.client_id,
    label: r.label,
    deliveryAddress: r.delivery_address,
    details: r.details,
    latitude: r.latitude,
    longitude: r.longitude,
    selected: !!r.selected,
  }));
  bouffStorage.setItem(key, JSON.stringify(remote));
}

async function readAddresses(): Promise<StoredAddress[]> {
  const key = await addressesKey();
  if (!key) return [];
  if (pendingAddressPush.has(key)) {
    // Une modification faite hors ligne attend encore : on la renvoie d'abord.
    await pushAddresses(readLocalAddresses(key))
      .then(() => pendingAddressPush.delete(key))
      .catch(() => {});
  } else {
    await pullAddresses(key).catch(() => {});
  }
  return readLocalAddresses(key);
}

async function writeAddresses(list: StoredAddress[]) {
  const key = await addressesKey();
  if (!key) throw new Error("Connectez-vous pour enregistrer une adresse.");
  const next = list.slice(0, 20);
  bouffStorage.setItem(key, JSON.stringify(next));
  try {
    await pushAddresses(next);
    addressesSynced.add(key);
  } catch {
    // Sans réseau, l'adresse reste sur le téléphone ; on ne relira pas le compte
    // avant d'avoir réussi à l'y envoyer, pour ne pas l'écraser.
    addressesSynced.add(key);
    pendingAddressPush.add(key);
  }
}

function normalizeAddress(input: any): Omit<StoredAddress, "_id" | "selected"> {
  const lat = Number(input.latitude);
  const lng = Number(input.longitude);
  return {
    label: String(input.label ?? "Adresse"),
    deliveryAddress: String(input.deliveryAddress ?? "").slice(0, 300),
    details: input.details ? String(input.details).slice(0, 300) : null,
    latitude: Number.isFinite(lat) ? lat : null,
    longitude: Number.isFinite(lng) ? lng : null,
  };
}

function mapAddress(a: StoredAddress) {
  return {
    _id: a._id,
    id: a._id,
    label: a.label,
    deliveryAddress: a.deliveryAddress,
    details: a.details,
    location: { coordinates: [String(a.longitude ?? 0), String(a.latitude ?? 0)] },
    selected: a.selected,
  };
}

async function addressesPayload() {
  const uid = await currentUserId();
  return { _id: uid, addresses: (await readAddresses()).map(mapAddress) };
}

async function profileWithAddresses() {
  const base = await profileWithAddressesRaw();
  if (!base) return base;
  const prefs = engagement.pushPrefs();
  return {
    ...base,
    notificationToken: engagement.storedPushToken(),
    isOrderNotification: prefs.order,
    isOfferNotification: prefs.offer,
    favourite: [...(await engagement.favoriteIds().catch(() => new Set<string>()))],
  };
}

async function profileWithAddressesRaw() {
  const profile = await auth.fetchProfile();
  if (!profile) return null;
  return { ...profile, addresses: (await readAddresses()).map(mapAddress) };
}

// Frais de livraison : la zone est retrouvée à partir du texte de l'adresse
// (quartier), sinon la zone par défaut de Parakou.
async function selectZoneFor(address: StoredAddress) {
  const menu = await loadMenu();
  const needle = `${address.deliveryAddress} ${address.details ?? ""}`.toLowerCase();
  const match = menu.zones.find((z) => needle.includes(z.name.toLowerCase()));
  setSelectedZoneId(match?.id ?? null);
}

// Fermer la session de la base quand l'app déconnecte le client.
subscribeToSessionInvalidation(() => {
  void bouffDb().auth.signOut();
});

/* ------------------------------------------------------------------ */
/* Abonnements temps réel (suivi de commande)                          */
/* ------------------------------------------------------------------ */

const subscriptions = new Set([
  "SingleVendorOrderStatusChanged",
  "SingleVendorOrderTrackingUpdated",
  "SingleVendorPaymentSuccess",
  "OrderStatusChanged",
]);

function subscribe(operationName: string, observer: any) {
  const db = bouffDb();
  const channel = db
    .channel(`bouff-orders-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "orders" },
      async (payload: any) => {
        const row = payload.new;
        const details = await orders.orderDetails(row.id);
        if (!details?.rawOrder) return;
        if (operationName === "SingleVendorPaymentSuccess") return;
        if (operationName === "SingleVendorOrderTrackingUpdated") {
          observer.next({
            data: {
              subscriptionOrderTracking: {
                orderId: details.rawOrder.orderId,
                status: details.rawOrder.orderStatus,
                riderLocation: null,
                eta: details.rawOrder.eta ?? null,
              },
            },
          });
          return;
        }
        observer.next({
          data: {
            orderStatusChanged: {
              userId: row.customer_id,
              origin: "bouff",
              rawOrder: details.rawOrder,
            },
          },
        });
      },
    )
    .subscribe();

  // Client sans compte : statut diffusé en direct sur le canal de sa commande.
  const stopGuest = subscribeGuestOrders(async (p) => {
    if (operationName !== "SingleVendorOrderTrackingUpdated") return;
    const details = await orders.orderDetails(p.order_number);
    if (!details?.rawOrder) return;
    observer.next({
      data: {
        subscriptionOrderTracking: {
          orderId: details.rawOrder.orderId,
          status: details.rawOrder.orderStatus,
          riderLocation: null,
          eta: details.rawOrder.eta ?? null,
        },
      },
    });
  });

  return () => {
    stopGuest();
    void db.removeChannel(channel);
  };
}

/* ------------------------------------------------------------------ */
/* Le lien Apollo                                                      */
/* ------------------------------------------------------------------ */

function rootFields(document: DocumentNode): string[] {
  const definition = document.definitions.find(
    (d): d is OperationDefinitionNode => d.kind === "OperationDefinition",
  );
  if (!definition) return [];
  return definition.selectionSet.selections
    .map((selection) =>
      selection.kind === "Field"
        ? (selection.alias?.value ?? selection.name.value)
        : null,
    )
    .filter((name): name is string => Boolean(name));
}

// Nouveaux messages du chat : vérification rapide tant que le chat est ouvert
// (fonctionne aussi pour les clients sans compte).
function subscribeMessages(order: string, observer: any) {
  const seen = new Set<string>();
  let stopped = false;
  let first = true;
  const tick = async () => {
    try {
      const list = await orders.listMessages(order);
      for (const m of list) {
        if (seen.has(m.id)) continue;
        seen.add(m.id);
        if (!first && !stopped) observer.next({ data: { subscriptionNewMessage: m } });
      }
      first = false;
    } catch {
      /* réessai au prochain passage */
    }
  };
  void tick();
  const timer = setInterval(tick, 4000);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}

export function createBouffLink(): ApolloLink {
  return new ApolloLink(
    (operation: Operation) =>
      new Observable<any>((observer) => {
        const name = operation.operationName;

        if (name === "SingleVendorOrderTrackingUpdated") {
          const id = String(operation.variables?.id ?? "");
          const stopStatus = subscribe(name, observer);
          const timer = setInterval(async () => {
            try {
              const t = await orders.trackOrder(id);
              if (t) observer.next({ data: { subscriptionOrderTracking: t } });
            } catch {
              /* nouvel essai dans 10 s */
            }
          }, 10000);
          return () => {
            clearInterval(timer);
            stopStatus();
          };
        }

        if (name === "SubscriptionNewMessage") {
          return subscribeMessages(String(operation.variables?.order ?? ""), observer);
        }

        if (subscriptions.has(name)) {
          return subscribe(name, observer);
        }

        const resolver = resolvers[name];
        if (!resolver) {
          // Opération non couverte : réponse vide plutôt qu'une erreur d'écran.
          const empty: Record<string, any> = {};
          for (const field of rootFields(operation.query)) empty[field] = null;
          if (process.env.NODE_ENV !== "production") {
            console.warn(`[BOUFF] opération non branchée : ${name}`);
          }
          observer.next({ data: empty });
          observer.complete();
          return;
        }

        let cancelled = false;
        engagement
          .favoriteIds()
          .catch(() => new Set<string>())
          .then((ids) => {
            favSet = ids;
            return resolver(operation.variables ?? {});
          })
          .then((data) => {
            if (cancelled) return;
            observer.next({ data });
            observer.complete();
          })
          .catch((error) => {
            if (cancelled) return;
            observer.error(error);
          });

        return () => {
          cancelled = true;
        };
      }),
  );
}
