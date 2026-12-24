import {
  BASE_PLAN_IDS,
  LIFETIME_PURCHASE_OPTION_ID,
  PRODUCT_IDS,
  buyPlan,
  loadStoreProducts,
} from '@/lib/billing';
import * as ExpoIap from 'expo-iap';

describe('Play Console billing wiring', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('pins the exact Play Console Product IDs and Base Plan IDs', () => {
    expect(PRODUCT_IDS).toEqual({
      monthly: 'gita_premium_monthly',
      yearly: 'gita_premium_yearly',
      lifetime: 'gita_premium_lifetime',
    });
    expect(BASE_PLAN_IDS).toEqual({
      monthly: 'monthly-base',
      yearly: 'yearly-base',
    });
    expect(LIFETIME_PURCHASE_OPTION_ID).toBe('lifetime-buy');
  });

  it('matches the exact monthly-base and yearly-base offer tokens', async () => {
    (ExpoIap.fetchProducts as jest.Mock).mockImplementation(({ type }: { type: string }) => {
      if (type === 'subs') {
        return Promise.resolve([
          {
            id: 'gita_premium_monthly',
            displayPrice: '₹99.00',
            subscriptionOffers: [
              {
                basePlanIdAndroid: 'other-plan',
                displayPrice: '₹199.00',
                offerTokenAndroid: 'wrong-token',
              },
              {
                basePlanIdAndroid: 'monthly-base',
                displayPrice: '₹99.00',
                offerTokenAndroid: 'tok-monthly',
              },
            ],
          },
          {
            id: 'gita_premium_yearly',
            displayPrice: '₹899.00',
            subscriptionOffers: [
              {
                basePlanIdAndroid: 'yearly-base',
                displayPrice: '₹899.00',
                offerTokenAndroid: 'tok-yearly',
              },
            ],
          },
        ]);
      }
      return Promise.resolve([
        {
          id: 'gita_premium_lifetime',
          displayPrice: '₹1,499.00',
        },
      ]);
    });

    const products = await loadStoreProducts();
    expect(products.monthly?.offerTokenAndroid).toBe('tok-monthly');
    expect(products.monthly?.displayPrice).toBe('₹99.00');
    expect(products.yearly?.offerTokenAndroid).toBe('tok-yearly');
    expect(products.yearly?.displayPrice).toBe('₹899.00');
    expect(products.lifetime?.displayPrice).toBe('₹1,499.00');

    await buyPlan('yearly', products.yearly);
    expect(ExpoIap.requestPurchase).toHaveBeenCalledWith({
      type: 'subs',
      request: {
        apple: { sku: 'gita_premium_yearly' },
        google: {
          skus: ['gita_premium_yearly'],
          subscriptionOffers: [{ sku: 'gita_premium_yearly', offerToken: 'tok-yearly' }],
        },
      },
    });

    await buyPlan('lifetime', products.lifetime);
    expect(ExpoIap.requestPurchase).toHaveBeenCalledWith({
      type: 'in-app',
      request: {
        apple: { sku: 'gita_premium_lifetime' },
        google: { skus: ['gita_premium_lifetime'] },
      },
    });
  });
});
