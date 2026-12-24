import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { ScreenShell } from '@/components/screen-shell';
import { STUDY_PLANS } from '@/constants/study-plans';
import { FontFamily, Layout, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { tapFeedback } from '@/lib/haptics';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

export default function StudyPlansScreen() {
  const router = useRouter();
  const { colors } = useReadingTheme();
  const isPremium = useSettings((state) => state.isPremium);
  const completedPlanDays = useLibrary((state) => state.completedPlanDays);

  return (
    <ScreenShell
      showBack
      variant="plain"
      title="Guided Study Plans"
      subtitle="Short daily paths pairing real verses with explanations & reflection">
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {STUDY_PLANS.map((plan) => {
          const locked = !plan.isFree && !isPremium;
          const done = completedPlanDays[plan.id]?.length ?? 0;
          const total = plan.days.length;
          const pct = total > 0 ? done / total : 0;

          return (
            <Pressable
              key={plan.id}
              accessibilityRole="button"
              onPress={() => {
                tapFeedback();
                if (locked) {
                  router.push('/subscription');
                } else {
                  router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
                }
              }}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}>
              <View style={styles.topRow}>
                <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name={plan.icon} size={20} color={colors.accent} />
                </View>

                <View
                  style={[
                    styles.tagChip,
                    { backgroundColor: locked ? `${colors.gold}22` : colors.accentSoft },
                  ]}>
                  {locked ? <Ionicons name="lock-closed" size={11} color={colors.gold} /> : null}
                  <Text
                    style={[
                      styles.tagText,
                      { color: locked ? colors.gold : colors.accent },
                    ]}>
                    {locked ? `${total} days · Pro` : done === total ? 'Completed' : `${done}/${total} days`}
                  </Text>
                </View>
              </View>

              <Text style={[styles.title, { color: colors.text }]}>{plan.title}</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {plan.subtitle}
              </Text>

              {!locked ? (
                <View style={styles.progressWrap}>
                  <ProgressBar value={pct} height={5} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.gutter,
    paddingTop: Space.md,
    paddingBottom: Space.xxxl,
    gap: Space.md,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  title: {
    fontFamily: FontFamily.uiBold,
    fontSize: 16.5,
  },
  subtitle: {
    fontFamily: FontFamily.ui,
    fontSize: 13.5,
    lineHeight: 20,
  },
  progressWrap: {
    marginTop: Space.xs,
  },
});
