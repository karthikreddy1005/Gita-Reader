import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { FontFamily, Layout, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { useT } from '@/i18n';
import { adsConfig, useAdsReady, type AdPlacement } from '@/lib/ads';
import { showAdFreeRewarded, useRewardedReady } from '@/lib/full-screen-ads';
import { tapFeedback } from '@/lib/haptics';
import { useSettings } from '@/store/settings';

type Props = {
  placement: AdPlacement;
};

/**
 * The single AdMob banner. Stays out of the reader, waits for consent and SDK
 * initialisation, and disappears for Premium or during a rewarded ad-free day.
 * Under it, an opt-in offer: watch a short video for 24 hours without ads.
 */
export function AdBanner({ placement }: Props) {
  const t = useT();
  const isPremium = useSettings((state) => state.isPremium);
  // Read on render; the banner reappears on the next render after the day ends.
  const adFree = useSettings((state) => state.adFreeUntil > Date.now());
  const ready = useAdsReady((state) => state.ready);
  const rewardedLoaded = useRewardedReady((state) => state.loaded);
  const { colors } = useReadingTheme();

  if (isPremium || adFree || !ready || !adsConfig.placements[placement]) return null;

  return (
    <View accessibilityLabel="Advertisement" style={styles.container}>
      <BannerAd
        unitId={adsConfig.unitIds[placement]}
        size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
      />
      {rewardedLoaded ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            tapFeedback();
            showAdFreeRewarded();
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <Text style={[styles.offer, { color: colors.accent }]}>
            {t('ad.watchToGoAdFree')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Adaptive banners size to the full screen width, so cancel the screen gutter.
  container: { alignItems: 'center', marginHorizontal: -Layout.gutter, gap: Space.sm },
  offer: { fontFamily: FontFamily.uiMedium, fontSize: 13 },
});
