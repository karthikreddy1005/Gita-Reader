import {
  Column,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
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
  const track = isDark ? '#1F2229' : '#E6DCCB';

  const safeGoal = props.dailyGoal > 0 ? props.dailyGoal : 3;
  const ratio = Math.max(0, Math.min(1, props.todayCount / safeGoal));

  return (
    <Column
      modifiers={[fillMaxSize(), background(bg), cornerRadius(20), paddingAll(14)]}>
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color={accent} style={{ fontSize: 12, fontWeight: 'bold' }}>
          {`गीता · ${props.refText}`}
        </Text>
        <Text color={gold} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.streakLabel}
        </Text>
      </Row>

      <Spacer modifiers={[height(6)]} />

      <Text color={primary} maxLines={2} style={{ fontSize: 14, fontWeight: '600' }}>
        {props.devanagari}
      </Text>

      <Spacer modifiers={[height(4)]} />

      <Text color={secondary} maxLines={2} style={{ fontSize: 12 }}>
        {props.translation}
      </Text>

      <Spacer modifiers={[height(8)]} />

      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color={secondary} maxLines={1} style={{ fontSize: 10 }}>
          {props.chapterTitle}
        </Text>
        <Text color={accent} maxLines={1} style={{ fontSize: 10, fontWeight: 'bold' }}>
          {props.progressLabel}
        </Text>
      </Row>

      <Spacer modifiers={[height(4)]} />

      <LinearProgressIndicator
        progress={ratio}
        color={accent}
        trackColor={track}
        modifiers={[fillMaxWidth(), height(5)]}
      />
    </Column>
  );
}

export const ShlokaWidget = createWidget<ShlokaWidgetProps>(
  'ShlokaWidget',
  ShlokaWidgetLayout,
  INITIAL_SHLOKA_WIDGET_PROPS
);
