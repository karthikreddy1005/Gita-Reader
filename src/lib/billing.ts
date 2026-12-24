/**
 * In-app purchase & subscription service backed by `expo-iap` (OpenIAP).
 *
 * Store SKUs must be created in Google Play Console & App Store Connect:
 *   - `gita_premium_monthly`  (auto-renewing subscription)
 *   - `gita_premium_yearly`   (auto-renewing subscription)
 *   - `gita_premium_lifetime` (non-consumable one-time purchase)
 *
 * Until those SKUs exist in the store console, calls degrade gracefully and
 * return `available: false` with a clear message instead of crashing.
 */

import { Platform } from 'react-native';
import {
  deepLinkToSubscriptions,
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases as storeRestorePurchases,
  type Product,
  type ProductSubscription,
  type Purchase,
} from 'expo-iap';

import { useSettings } from '@/store/settings';

export type PlanId = 'monthly' | 'yearly' | 'lifetime';

export const PRODUCT_IDS: Record<PlanId, string> = {
  monthly: 'gita_premium_monthly',
  yearly: 'gita_premium_yearly',
  lifetime: 'gita_premium_lifetime',
};

/** Exact Base Plan IDs configured in Google Play Console. */
export const BASE_PLAN_IDS: Record<'monthly' | 'yearly', string> = {
  monthly: 'monthly-base',
  yearly: 'yearly-base',
};

/** Exact Purchase Option ID configured on `gita_premium_lifetime` in Play Console. */
export const LIFETIME_PURCHASE_OPTION_ID = 'lifetime-buy';

const SUB_SKUS = [PRODUCT_IDS.monthly, PRODUCT_IDS.yearly];
const INAPP_SKUS = [PRODUCT_IDS.lifetime];
const ALL_SKUS = new Set([...SUB_SKUS, ...INAPP_SKUS]);

export type StoreProductInfo = {
  id: PlanId;
  sku: string;
  displayPrice: string;
  basePlanIdAndroid?: string;
  offerTokenAndroid?: string;
};

let connected = false;
let listeners: { remove: () => void }[] = [];

function hasPremiumEntitlement(purchase: Purchase): boolean {
  return ALL_SKUS.has(purchase.productId);
}

async function handlePurchaseUpdate(purchase: Purchase) {
  if (!hasPremiumEntitlement(purchase)) return;
  try {
    // Finish transaction as non-consumable / subscription so Google/Apple never auto-refund.
    await finishTransaction({ purchase, isConsumable: false });
  } catch {
    // Store will replay unfinished transactions on next launch.
  }
  useSettings.getState().setPremium(true);
}

export async function connectBilling(onError?: (message: string) => void): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (connected) return true;
  try {
    await initConnection();
    connected = true;
    listeners.push(
      purchaseUpdatedListener((purchase) => {
        void handlePurchaseUpdate(purchase);
      }),
      purchaseErrorListener((error) => {
        if (error?.message) onError?.(error.message);
      })
    );
    return true;
  } catch {
    connected = false;
    return false;
  }
}

export async function disconnectBilling(): Promise<void> {
  for (const sub of listeners) sub.remove();
  listeners = [];
  if (!connected) return;
  connected = false;
  try {
    await endConnection();
  } catch {
    // ignore shutdown errors
  }
}

function priceOf(item: Product | ProductSubscription): string | undefined {
  if ('displayPrice' in item && typeof item.displayPrice === 'string' && item.displayPrice) {
    return item.displayPrice;
  }
  return undefined;
}

/** Fetches live localized prices from Play Store / App Store when configured. */
export async function loadStoreProducts(
  onError?: (message: string) => void
): Promise<Partial<Record<PlanId, StoreProductInfo>>> {
  const ready = await connectBilling(onError);
  if (!ready) return {};

  const out: Partial<Record<PlanId, StoreProductInfo>> = {};

  try {
    const subs = await fetchProducts({ skus: SUB_SKUS, type: 'subs' });
    if (Array.isArray(subs)) {
      for (const sub of subs) {
        const planId: 'monthly' | 'yearly' =
          sub.id === PRODUCT_IDS.yearly ? 'yearly' : 'monthly';
        const expectedBasePlan = BASE_PLAN_IDS[planId];

        const offers =
          'subscriptionOffers' in sub && Array.isArray(sub.subscriptionOffers)
            ? sub.subscriptionOffers
            : [];
        const matchedOffer =
          offers.find((o) => o.basePlanIdAndroid === expectedBasePlan) ?? offers[0];

        const displayPrice = matchedOffer?.displayPrice || priceOf(sub);
        if (!displayPrice) continue;

        const entry: StoreProductInfo = {
          id: planId,
          sku: sub.id,
          displayPrice,
          ...(matchedOffer?.basePlanIdAndroid
            ? { basePlanIdAndroid: matchedOffer.basePlanIdAndroid }
            : {}),
          ...(matchedOffer?.offerTokenAndroid
            ? { offerTokenAndroid: matchedOffer.offerTokenAndroid }
            : {}),
        };
        out[planId] = entry;
      }
    }
  } catch {
    // Store products not yet available — caller keeps fallback UI labels.
  }

  try {
    const inApps = await fetchProducts({ skus: INAPP_SKUS, type: 'in-app' });
    if (Array.isArray(inApps)) {
      for (const item of inApps) {
        const displayPrice = priceOf(item);
        if (displayPrice && item.id === PRODUCT_IDS.lifetime) {
          out.lifetime = { id: 'lifetime', sku: item.id, displayPrice };
        }
      }
    }
  } catch {
    // ignore if lifetime SKU is not yet synced
  }

  return out;
}

/** Opens Google Play / App Store subscription management for the user. */
export async function manageSubscriptions(planId: 'monthly' | 'yearly' = 'monthly'): Promise<void> {
  try {
    await deepLinkToSubscriptions({
      skuAndroid: PRODUCT_IDS[planId],
      packageNameAndroid: 'app.gitareader.mobile',
    });
  } catch {
    // ignore if store app is unavailable
  }
}

export type PurchaseResult = { ok: true } | { ok: false; reason: 'unavailable' | 'failed' };

/** Initiates a real store purchase sheet for monthly, yearly, or lifetime. */
export async function buyPlan(
  planId: PlanId,
  storeInfo?: StoreProductInfo
): Promise<PurchaseResult> {
  const ready = await connectBilling();
  if (!ready || !storeInfo) return { ok: false, reason: 'unavailable' };

  const sku = PRODUCT_IDS[planId];
  try {
    if (planId === 'lifetime') {
      await requestPurchase({
        type: 'in-app',
        request: {
          apple: { sku },
          google: { skus: [sku] },
        },
      });
    } else {
      await requestPurchase({
        type: 'subs',
        request: {
          apple: { sku },
          google: {
            skus: [sku],
            ...(storeInfo.offerTokenAndroid
              ? { subscriptionOffers: [{ sku, offerToken: storeInfo.offerTokenAndroid }] }
              : {}),
          },
        },
      });
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Restores active subscriptions or lifetime purchases from Play/App Store. */
export async function restorePremium(): Promise<boolean> {
  const ready = await connectBilling();
  if (!ready) return false;
  try {
    await storeRestorePurchases();
    const purchases = await getAvailablePurchases();
    const active = purchases.some(hasPremiumEntitlement);
    if (active) useSettings.getState().setPremium(true);
    return active;
  } catch {
    return false;
  }
}

/**
 * Silent launch-time entitlement check. Only mutates `isPremium` when the store
 * connection succeeds and returns a valid purchase query, so offline readers or
 * builds before SKUs are created are never logged out of local preview state.
 */
export async function syncPremiumEntitlement(): Promise<void> {
  const ready = await connectBilling();
  if (!ready) return;
  try {
    const purchases = await getAvailablePurchases();
    if (!Array.isArray(purchases)) return;
    const hasActive = purchases.some(hasPremiumEntitlement);
    if (hasActive) {
      useSettings.getState().setPremium(true);
    } else if (purchases.length === 0) {
      const subs = await fetchProducts({ skus: SUB_SKUS, type: 'subs' }).catch(() => []);
      const inApps = await fetchProducts({ skus: INAPP_SKUS, type: 'in-app' }).catch(() => []);
      const storeConfigured =
        (Array.isArray(subs) && subs.length > 0) || (Array.isArray(inApps) && inApps.length > 0);
      if (storeConfigured) useSettings.getState().setPremium(false);
    }
  } catch {
    // Keep existing local entitlement when offline or store is unreachable.
  }
}
