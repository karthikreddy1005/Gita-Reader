import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createCustomNotification } from 'expo-widgets';

export type ShlokaNotificationProps = {
  title: string;
  devanagari: string;
  translation: string;
  meta: string;
};

/**
 * Android lock-screen & notification-shade Shloka card powered by expo-widgets.
 * Uses only Jetpack Compose Glance-compatible primitives inside the `'widget'`
 * directive so it renders natively even when the React Native UI is closed.
 */
export const ShlokaLockScreenNotification = createCustomNotification<ShlokaNotificationProps>(
  'ShlokaLockScreenNotification',
  (props, environment) => {
    'widget';
    const isDark = environment.colorScheme === 'dark';
    const primary = isDark ? '#F5F6FA' : '#111827';
    const secondary = isDark ? '#B6BCCB' : '#4B5563';
    const accent = isDark ? '#8EA6FF' : '#3D63F0';

    return {
      collapsed: (
        <Column modifiers={[fillMaxWidth(), paddingAll(8)]}>
          <Row modifiers={[fillMaxWidth()]}>
            <Text color={accent} style={{ fontSize: 12, fontWeight: 'bold' }}>
              {props.title}
            </Text>
          </Row>
          <Text color={primary} maxLines={1} style={{ fontSize: 13 }}>
            {props.translation || props.devanagari}
          </Text>
        </Column>
      ),
      expanded: (
        <Column modifiers={[fillMaxWidth(), paddingAll(12)]}>
          <Text color={accent} style={{ fontSize: 12, fontWeight: 'bold' }}>
            {props.title}
          </Text>
          <Text color={primary} maxLines={2} style={{ fontSize: 14, fontWeight: '600' }}>
            {props.devanagari}
          </Text>
          <Text color={secondary} maxLines={3} style={{ fontSize: 13 }}>
            {props.translation}
          </Text>
          <Text color={accent} maxLines={1} style={{ fontSize: 11, fontWeight: '600' }}>
            {props.meta}
          </Text>
        </Column>
      ),
      headsUp: (
        <Column modifiers={[fillMaxWidth(), paddingAll(10)]}>
          <Text color={accent} style={{ fontSize: 12, fontWeight: 'bold' }}>
            {props.title}
          </Text>
          <Text color={primary} maxLines={2} style={{ fontSize: 13 }}>
            {props.translation || props.devanagari}
          </Text>
        </Column>
      ),
    };
  }
);
