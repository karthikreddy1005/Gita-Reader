import {
  AdEventType,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { create } from 'zustand';

import { useAdsReady } from '@/lib/ads';
import { useSettings } from '@/store/settings';

/**
 * Full-screen ads: an interstitial between chapters and an opt-in rewarded ad
 * that turns ads off for a day. Neither ever appears while a chapter is open.
 *
 * Debug builds always use Google's test units. Release builds read the real
 * units from EXPO_PUBLIC_ADMOB_* and fall back to test units until those exist,
 * so a release build can never show a live ad from the wrong account.
 */
export const fullScreenUnitIds = {
  interstitial: __DEV__
    ? TestIds.INTERSTITIAL
    : (process.env.EXPO_PUBLIC_ADMOB_CHAPTER_INTERSTITIAL_ID ?? TestIds.INTERSTITIAL),
  rewarded: __DEV__
    ? TestIds.REWARDED
    : (process.env.EXPO_PUBLIC_ADMOB_AD_FREE_REWARDED_ID ?? TestIds.REWARDED),
};

/** Chapter opens before the first interstitial, and between later ones. */
export const INTERSTITIAL_EVERY = 3;
/** Minimum gap between two interstitials. */
export const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000;
/** How long the rewarded ad turns ads off. */
export const AD_FREE_MS = 24 * 60 * 60 * 1000;

/** True while ads should be hidden: Premium, or inside a rewarded ad-free day. */
export function adsSuppressed(now = Date.now()) {
  const { isPremium, adFreeUntil } = useSettings.getState();
  return isPremium || now < adFreeUntil;
}

export const useRewardedReady = create<{ loaded: boolean }>(() => ({ loaded: false }));

let interstitial: InterstitialAd | null = null;
let interstitialLoaded = false;
let rewarded: RewardedAd | null = null;
let chapterOpens = 0;
let lastShownAt = 0;

function loadInterstitial() {
  if (!interstitial) {
    interstitial = InterstitialAd.createForAdRequest(fullScreenUnitIds.interstitial);
    interstitial.addAdEventListener(AdEventType.LOADED, () => {
      interstitialLoaded = true;
    });
    interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialLoaded = false;
      interstitial?.load();
    });
    interstitial.addAdEventListener(AdEventType.ERROR, () => {
      interstitialLoaded = false;
    });
  }
  interstitial.load();
}

function loadRewarded() {
  if (!rewarded) {
    rewarded = RewardedAd.createForAdRequest(fullScreenUnitIds.rewarded);
    rewarded.addAdEventListener(RewardedAdEventType.LOADED, () =>
      useRewardedReady.setState({ loaded: true })
    );
    rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () =>
      useSettings.getState().setAdFreeUntil(Date.now() + AD_FREE_MS)
    );
    rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      useRewardedReady.setState({ loaded: false });
      rewarded?.load();
    });
    rewarded.addAdEventListener(AdEventType.ERROR, () =>
      useRewardedReady.setState({ loaded: false })
    );
  }
  rewarded.load();
}

/** Preloads both formats once the SDK is initialised. Call once at app start. */
export function startFullScreenAds() {
  const begin = () => {
    loadInterstitial();
    loadRewarded();
  };
  if (useAdsReady.getState().ready) return begin();
  const unsubscribe = useAdsReady.subscribe((state) => {
    if (!state.ready) return;
    unsubscribe();
    begin();
  });
}

/**
 * Call when the reader opens a chapter. Shows the interstitial on every
 * INTERSTITIAL_EVERY-th open (never the first), at most once per cooldown,
 * before the chapter's verses are on screen. Returns whether it showed.
 */
export function maybeShowChapterInterstitial(now = Date.now()) {
  chapterOpens += 1;
  if (chapterOpens % INTERSTITIAL_EVERY !== 0) return false;
  if (adsSuppressed(now) || !interstitial || !interstitialLoaded) return false;
  if (now - lastShownAt < INTERSTITIAL_COOLDOWN_MS) return false;
  lastShownAt = now;
  interstitialLoaded = false;
  interstitial.show().catch(() => loadInterstitial());
  return true;
}

/** Shows the rewarded ad if one is loaded. The reward arrives via EARNED_REWARD. */
export function showAdFreeRewarded() {
  if (!rewarded || !useRewardedReady.getState().loaded) return false;
  rewarded.show().catch(() => loadRewarded());
  return true;
}
