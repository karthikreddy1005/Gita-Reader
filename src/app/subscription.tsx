import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamily, Layout, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { useT } from '@/i18n';
import {
  buyPlan,
  disconnectBilling,
  loadStoreProducts,
  manageSubscriptions,
  restorePremium,
  type PlanId,
  type StoreProductInfo,
} from '@/lib/billing';
import { tapFeedback } from '@/lib/haptics';
import { useSettings } from '@/store/settings';

type Plan = {
  id: PlanId;
  title: string;
  price: string;
  perMonth: string;
  duration: string;
  ribbon?: string;
};

export default function SubscriptionScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useReadingTheme();
  const isPremium = useSettings((state) => state.isPremium);
  const setPremium = useSettings((state) => state.setPremium);

  const [storeProducts, setStoreProducts] = useState<Partial<Record<PlanId, StoreProductInfo>>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    loadStoreProducts((message) => {
      if (active && !message.toLowerCase().includes('cancel')) {
        Alert.alert('Store error', message);
      }
    })
      .then((loaded) => {
        if (active) setStoreProducts(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
      void disconnectBilling();
    };
  }, []);

  /**
   * Uses live localized store prices when SKUs are configured in Play Console /
   * App Store Connect, falling back to clearly marked reference prices in dev.
   */
  const plans: Plan[] = [
    {
      id: 'monthly',
      title: t('subscription.planMonthlyTitle'),
      price: storeProducts.monthly?.displayPrice ?? '₹99.00',
      perMonth: `${storeProducts.monthly?.displayPrice ?? '₹99.00'} / ${t('subscription.periodMonth')}`,
      duration: t('subscription.planMonthlyDuration'),
    },
    {
      id: 'yearly',
      title: t('subscription.planYearlyTitle'),
      price: storeProducts.yearly?.displayPrice ?? '₹899.00',
      perMonth: storeProducts.yearly ? 'Best value yearly' : `₹74.92 / ${t('subscription.periodMonth')}`,
      duration: t('subscription.planYearlyDuration'),
      ribbon: t('subscription.planYearlyRibbon'),
    },
    {
      id: 'lifetime',
      title: 'Lifetime Unlock',
      price: storeProducts.lifetime?.displayPrice ?? '₹1,499.00',
      perMonth: 'Pay once · keep forever',
      duration: 'One-time purchase (no renewal)',
      ribbon: 'POPULAR',
    },
  ];

  const benefits = [
    {
      title: 'All 6 Guided Study Plans',
      body: 'Calm in anxiety, career clarity, focus, grief, peace & leadership paths.',
    },
    {
      title: t('subscription.benefitAdFreeTitle'),
      body: t('subscription.benefitAdFreeBody'),
    },
    {
      title: 'Audio, Word Meanings & Journal',
      body: 'All 700 verses with Sanskrit chanting, word glosses & private reflections.',
    },
  ];

  const [selected, setSelected] = useState<PlanId>('lifetime');
  const [showDetails, setShowDetails] = useState(false);
  const plan = plans.find((entry) => entry.id === selected) ?? plans[0];

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  const onSubscribe = async () => {
    tapFeedback();
    setBusy(true);
    const result = await buyPlan(plan.id, storeProducts[plan.id]);
    setBusy(false);

    if (result.ok) return;

    const buttons: {
      text: string;
      style?: 'cancel' | 'destructive' | 'default';
      onPress?: () => void;
    }[] = [{ text: 'OK', style: 'cancel' }];

    if (__DEV__) {
      buttons.push({
        text: 'Preview Premium',
        onPress: () => setPremium(true),
      });
    }

    Alert.alert(
      result.reason === 'unavailable' ? 'Store not configured yet' : 'Purchase unavailable',
      result.reason === 'unavailable'
        ? `Billing product "${plan.id}" is ready in code and will activate once created in Google Play Console / App Store Connect.`
        : 'The store could not complete this purchase. Please try again.',
      buttons
    );
  };

  const onRestore = async () => {
    tapFeedback();
    setBusy(true);
    const restored = await restorePremium();
    setBusy(false);
    Alert.alert(
      t('subscription.restoreTitle'),
      restored ? 'Your Premium access has been restored.' : t('subscription.restoreBody')
    );
  };

  if (isPremium) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            onPress={close}
            style={({ pressed }) => [
              styles.closeButton,
              { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
            ]}>
            <Ionicons name="close" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>{t('subscription.title')}</Text>
          <View style={{ width: 52 }} />
        </View>

        <View style={[styles.content, { flex: 1, justifyContent: 'center', gap: Space.lg }]}>
          <View style={[styles.badge, { borderColor: `${colors.gold}88`, alignSelf: 'center' }]}>
            <Ionicons name="checkmark-circle" size={14} color={colors.gold} />
            <Text style={[styles.badgeText, { color: colors.gold }]}>PRO ACTIVE</Text>
          </View>
          <Text style={[styles.headline, { color: colors.text }]}>
            You have Gita Reader Pro
          </Text>
          <Text style={[styles.lede, { color: colors.textSecondary }]}>
            Enjoy ad-free reading, all 6 Guided Study Plans, Sanskrit audio chanting, word meanings,
            and your personal reflection journal.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              router.replace('/plans');
            }}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Ionicons name="compass-outline" size={17} color={colors.accentText} />
            <Text style={[styles.ctaLabel, { color: colors.accentText }]}>
              Explore Guided Study Plans
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              void manageSubscriptions();
            }}
            style={styles.restoreLink}>
            <Text style={[styles.restoreLinkLabel, { color: colors.accent }]}>
              Manage Subscription in Store
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={10}
          onPress={close}
          style={({ pressed }) => [
            styles.closeButton,
            { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
          ]}>
          <Ionicons name="close" size={18} color={colors.text} />
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.text }]}>{t('subscription.title')}</Text>

        <Pressable accessibilityRole="button" hitSlop={10} onPress={onRestore}>
          <Text style={[styles.restore, { color: colors.accent }]}>{t('subscription.restore')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, Space.lg) + Space.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={[styles.badge, { borderColor: `${colors.gold}88` }]}>
          <Ionicons name="star" size={12} color={colors.gold} />
          <Text style={[styles.badgeText, { color: colors.gold }]}>{t('subscription.badge')}</Text>
        </View>

        <Text style={[styles.headline, { color: colors.text }]}>{t('subscription.headline')}</Text>
        <Text style={[styles.lede, { color: colors.textSecondary }]}>
          {t('subscription.lede')}
        </Text>

        {/* Benefits */}
        <View
          style={[
            styles.benefits,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {benefits.map((benefit) => (
            <View key={benefit.title} style={styles.benefitRow}>
              <View style={[styles.check, { backgroundColor: colors.accent }]}>
                <Ionicons name="checkmark" size={13} color={colors.accentText} />
              </View>
              <View style={styles.benefitText}>
                <Text style={[styles.benefitTitle, { color: colors.text }]}>{benefit.title}</Text>
                <Text style={[styles.benefitBody, { color: colors.textSecondary }]}>
                  {benefit.body}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plans */}
        {plans.map((entry) => {
          const active = entry.id === selected;
          return (
            <Pressable
              key={entry.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => {
                tapFeedback();
                setSelected(entry.id);
              }}
              style={({ pressed }) => [
                styles.plan,
                {
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                  borderWidth: active ? 1.4 : StyleSheet.hairlineWidth,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              {entry.ribbon ? (
                <View style={[styles.ribbon, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.ribbonText, { color: colors.accentText }]}>
                    {entry.ribbon}
                  </Text>
                </View>
              ) : null}

              <View style={styles.planText}>
                <Text style={[styles.planTitle, { color: active ? colors.accent : colors.text }]}>
                  {entry.title}
                </Text>
                <Text style={[styles.planSubtitle, { color: colors.textSecondary }]}>
                  {entry.duration}
                </Text>
              </View>

              <View style={styles.planPrice}>
                <Text style={[styles.priceValue, { color: active ? colors.accent : colors.text }]}>
                  {entry.price}
                </Text>
                <Text style={[styles.priceUnit, { color: colors.textTertiary }]}>
                  {entry.perMonth}
                </Text>
              </View>
            </Pressable>
          );
        })}

        {/* Detail table, collapsed by default — store receipts are reference
            material, not a selling point. */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showDetails }}
          onPress={() => {
            tapFeedback();
            setShowDetails((open) => !open);
          }}
          style={({ pressed }) => [styles.detailsToggle, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={[styles.detailsLabel, { color: colors.textSecondary }]}>
            {t('subscription.planDetails')}
          </Text>
          <Ionicons
            name={showDetails ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={colors.textTertiary}
          />
        </Pressable>

        {showDetails ? (
          <View
            style={[styles.table, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Row label={t('subscription.detailTitle')} value={plan.title} />
            <Row label={t('subscription.detailDuration')} value={plan.duration} />
            <Row label={t('subscription.detailPrice')} value={plan.price} />
            <Row label={t('subscription.detailPricePerUnit')} value={plan.perMonth} accent />
          </View>
        ) : null}

        {/* CTA */}
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => {
            void onSubscribe();
          }}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.accent, opacity: pressed || busy ? 0.7 : 1 },
          ]}>
          <Ionicons name="star" size={17} color={colors.accentText} />
          <Text style={[styles.ctaLabel, { color: colors.accentText }]}>
            {plan.id === 'lifetime'
              ? `Unlock Lifetime for ${plan.price}`
              : t('subscription.cta', {
                  price: plan.price,
                  period:
                    plan.id === 'yearly'
                      ? t('subscription.periodYear')
                      : t('subscription.periodMonth'),
                })}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => {
            void onRestore();
          }}
          style={styles.restoreLink}>
          <Text style={[styles.restoreLinkLabel, { color: colors.textSecondary }]}>
            {t('subscription.restorePurchases')}
          </Text>
        </Pressable>

        <View style={[styles.divider, { backgroundColor: colors.hairline }]} />

        <Text style={[styles.legal, { color: colors.textSecondary }]}>
          {t('subscription.legalAgreePrefix')}
          <Text
            style={{ color: colors.accent }}
            onPress={() =>
              Linking.openURL('https://karthikreddy1005.github.io/gitareader/terms.html').catch(
                () => {}
              )
            }>
            {t('subscription.termsOfUse')}
          </Text>
          {t('subscription.legalAnd')}
          <Text
            style={{ color: colors.accent }}
            onPress={() =>
              Linking.openURL('https://karthikreddy1005.github.io/gitareader/privacy.html').catch(
                () => {}
              )
            }>
            {t('subscription.privacyPolicy')}
          </Text>
          .
        </Text>
        <Text style={[styles.legal, styles.legalMuted, { color: colors.textTertiary }]}>
          {t('subscription.legalDisclaimer')}
        </Text>
      </ScrollView>
    </View>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  const { colors } = useReadingTheme();
  return (
    <View style={styles.tableRow}>
      <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.tableValue, { color: accent ? colors.accent : colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.gutter,
    paddingVertical: Space.md,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontFamily: FontFamily.uiBold, fontSize: 17, letterSpacing: -0.3 },
  restore: { fontFamily: FontFamily.uiSemibold, fontSize: 14.5 },
  content: { paddingHorizontal: Layout.gutter, paddingTop: Space.lg, gap: Space.md },
  badge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Space.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  badgeText: { fontFamily: FontFamily.uiBold, fontSize: 10.5, letterSpacing: 1.1 },
  headline: {
    fontFamily: FontFamily.uiBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
    textAlign: 'center',
    marginTop: Space.sm,
  },
  lede: {
    fontFamily: FontFamily.ui,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: Space.sm,
  },
  benefits: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.lg,
    marginTop: Space.sm,
  },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  check: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  benefitText: { flex: 1, gap: 2 },
  benefitTitle: { fontFamily: FontFamily.uiSemibold, fontSize: 15 },
  benefitBody: { fontFamily: FontFamily.ui, fontSize: 13, lineHeight: 19 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.xl,
  },
  ribbon: {
    position: 'absolute',
    top: -9,
    right: Space.lg,
    paddingHorizontal: Space.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  ribbonText: { fontFamily: FontFamily.uiBold, fontSize: 9.5, letterSpacing: 0.7 },
  planText: { flex: 1, gap: 3 },
  planTitle: { fontFamily: FontFamily.uiBold, fontSize: 17, letterSpacing: -0.3 },
  planSubtitle: { fontFamily: FontFamily.ui, fontSize: 12.5 },
  planPrice: { alignItems: 'flex-end', gap: 2 },
  priceValue: { fontFamily: FontFamily.uiBold, fontSize: 20, letterSpacing: -0.5 },
  priceUnit: { fontFamily: FontFamily.ui, fontSize: 11.5 },
  table: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.lg,
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Space.xs,
  },
  detailsLabel: { fontFamily: FontFamily.uiMedium, fontSize: 13 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: Space.md,
  },
  tableLabel: { fontFamily: FontFamily.ui, fontSize: 13.5 },
  tableValue: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 13.5,
    textAlign: 'right',
    flexShrink: 1,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    height: 54,
    borderRadius: Radius.md,
    marginTop: Space.sm,
  },
  ctaLabel: { fontFamily: FontFamily.uiBold, fontSize: 16, letterSpacing: -0.2 },
  restoreLink: { alignItems: 'center', paddingVertical: Space.md },
  restoreLinkLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: Space.sm },
  legal: {
    fontFamily: FontFamily.ui,
    fontSize: 12.5,
    lineHeight: 19,
    textAlign: 'center',
  },
  legalMuted: { fontSize: 11.5, lineHeight: 17 },
});
