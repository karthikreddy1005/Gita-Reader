/**
 * Pins the interstitial pacing: every third chapter open, never the first,
 * never inside the cooldown, never for Premium or during an ad-free day.
 */

const mockShow = jest.fn(() => Promise.resolve());
const listeners: Record<string, () => void> = {};

jest.mock('react-native-google-mobile-ads', () => {
  const makeAd = () => ({
    addAdEventListener: (type: string, fn: () => void) => {
      listeners[type] = fn;
      return () => {};
    },
    load: jest.fn(),
    show: mockShow,
  });
  return {
    __esModule: true,
    default: () => ({ initialize: jest.fn() }),
    AdsConsent: {},
    AdsConsentPrivacyOptionsRequirementStatus: {},
    AdEventType: { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'earned' },
    InterstitialAd: { createForAdRequest: makeAd },
    RewardedAd: { createForAdRequest: makeAd },
    TestIds: { ADAPTIVE_BANNER: 'b', INTERSTITIAL: 'i', REWARDED: 'r' },
  };
});

type Mod = typeof import('@/lib/full-screen-ads');

function setup(): { mod: Mod; settings: typeof import('@/store/settings') } {
  let mod!: Mod;
  let settings!: typeof import('@/store/settings');
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules is synchronous */
    require('@/lib/ads').useAdsReady.setState({ ready: true });
    settings = require('@/store/settings');
    mod = require('@/lib/full-screen-ads');
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  mod.startFullScreenAds();
  listeners.loaded();
  return { mod, settings };
}

beforeEach(() => mockShow.mockClear());

const T0 = 10_000_000;

it('shows on every third chapter open, outside the cooldown', () => {
  const { mod } = setup();
  expect(mod.maybeShowChapterInterstitial(T0)).toBe(false);
  expect(mod.maybeShowChapterInterstitial(T0)).toBe(false);
  expect(mod.maybeShowChapterInterstitial(T0)).toBe(true);
  listeners.loaded();
  // Third open again, but inside the cooldown.
  mod.maybeShowChapterInterstitial(T0 + 1);
  mod.maybeShowChapterInterstitial(T0 + 2);
  expect(mod.maybeShowChapterInterstitial(T0 + 3)).toBe(false);
  mod.maybeShowChapterInterstitial(T0 + mod.INTERSTITIAL_COOLDOWN_MS);
  mod.maybeShowChapterInterstitial(T0 + mod.INTERSTITIAL_COOLDOWN_MS);
  expect(mod.maybeShowChapterInterstitial(T0 + mod.INTERSTITIAL_COOLDOWN_MS)).toBe(true);
  expect(mockShow).toHaveBeenCalledTimes(2);
});

it('never shows for Premium or during an ad-free day', () => {
  const { mod, settings } = setup();
  settings.useSettings.getState().setAdFreeUntil(T0 + 1000);
  for (let i = 0; i < 3; i++) mod.maybeShowChapterInterstitial(T0);
  settings.useSettings.getState().setAdFreeUntil(0);
  settings.useSettings.getState().setPremium(true);
  for (let i = 0; i < 3; i++) mod.maybeShowChapterInterstitial(T0);
  expect(mockShow).not.toHaveBeenCalled();
});
