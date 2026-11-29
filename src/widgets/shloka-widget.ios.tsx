import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  lineLimit,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import {
  INITIAL_SHLOKA_WIDGET_PROPS,
  type ShlokaWidgetProps,
} from './shloka-widget.types';

export type { ShlokaWidgetProps };

function ShlokaWidgetLayout(props: ShlokaWidgetProps, environment: WidgetEnvironment) {
  'widget';
  const isDark = environment.colorScheme === 'dark';
  const bg = isDark ? '#101114' : '#FBF6EC';
  const primary = isDark ? '#FFFFFF' : '#241C14';
  const secondary = isDark ? '#A5ACB8' : '#6A5B4B';
  const accent = isDark ? '#6C8CFF' : '#8C6A3F';
  const gold = isDark ? '#E9B44C' : '#B8873E';

  const safeGoal = props.dailyGoal > 0 ? props.dailyGoal : 3;
  const ratio = Math.max(0, Math.min(1, props.todayCount / safeGoal));
  const compact = environment.widgetFamily === 'systemSmall';

  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[padding({ all: 12 }), containerBackground(bg, 'widget')]}>
      <HStack>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(accent)]}>
          {`गीता · ${props.refText}`}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(gold)]}>
          {props.streakLabel}
        </Text>
      </HStack>

      <Text
        modifiers={[
          font({ size: compact ? 13 : 14, weight: 'semibold' }),
          foregroundStyle(primary),
          lineLimit(compact ? 3 : 2),
        ]}>
        {props.devanagari}
      </Text>

      {!compact ? (
        <Text
          modifiers={[
            font({ size: 12 }),
            foregroundStyle(secondary),
            lineLimit(2),
          ]}>
          {props.translation}
        </Text>
      ) : null}

      <Spacer />

      <HStack>
        <Text modifiers={[font({ size: 10 }), foregroundStyle(secondary), lineLimit(1)]}>
          {props.chapterTitle}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 10, weight: 'semibold' }), foregroundStyle(accent)]}>
          {props.progressLabel}
        </Text>
      </HStack>

      <ProgressView value={ratio} />
    </VStack>
  );
}

export const ShlokaWidget = createWidget<ShlokaWidgetProps>(
  'ShlokaWidget',
  ShlokaWidgetLayout,
  INITIAL_SHLOKA_WIDGET_PROPS
);
