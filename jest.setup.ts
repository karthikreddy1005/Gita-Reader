/**
 * Jest setup shared by every suite.
 *
 * Native modules are replaced with inert doubles: the app must not need a
 * device, a disk or a haptic engine to be tested.
 */

import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// expo-font is only touched by the root layout, which no test renders, but
// mocking it keeps a stray import from pulling in the native loader.
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  isLoaded: jest.fn(() => true),
  loadAsync: jest.fn(() => Promise.resolve()),
}));

// Keep test output readable: React's act() warnings are noise here because
// zustand settles its persistence on a microtask.
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === 'string' && first.includes('not wrapped in act')) return;
    originalError(...(args as []));
  };
});

afterAll(() => {
  console.error = originalError;
});

// Firebase is native-only; tests get inert doubles.
jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(() => ({})),
  logEvent: jest.fn(() => Promise.resolve()),
  logScreenView: jest.fn(() => Promise.resolve()),
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
}));
jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(() => ({})),
  recordError: jest.fn(),
  setCrashlyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-google-mobile-ads', () => ({
  AdsConsent: {
    getUserChoices: jest.fn(() => Promise.resolve({ storeAndAccessInformationOnDevice: false })),
  },
}));

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en', languageTag: 'en-US' }]),
  getCalendars: jest.fn(() => [{ calendar: 'gregory', uses24hourClock: false }]),
}));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { LOW: 4, DEFAULT: 5, HIGH: 6, MAX: 7 },
  AndroidNotificationVisibility: { PUBLIC: 1, PRIVATE: 2, SECRET: 3 },
  AndroidNotificationPriority: { DEFAULT: 'default', HIGH: 'high', MAX: 'max' },
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  SchedulableTriggerInputTypes: {
    CALENDAR: 'calendar',
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    YEARLY: 'yearly',
    DATE: 'date',
    TIME_INTERVAL: 'timeInterval',
  },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true, status: 'granted' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true, status: 'granted' })),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('daily-gita-reminder')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(() => Promise.resolve(null)),
}));

jest.mock('expo-widgets', () => ({
  createWidget: jest.fn(() => ({
    reload: jest.fn(),
    updateSnapshot: jest.fn(),
    updateTimeline: jest.fn(),
  })),
  createCustomNotification: jest.fn(() => ({
    post: jest.fn(() => Promise.resolve({})),
    get: jest.fn(() => Promise.resolve(null)),
    getActive: jest.fn(() => Promise.resolve([])),
    cancelAll: jest.fn(() => Promise.resolve()),
  })),
}));

jest.mock('@expo/ui/jetpack-compose', () => ({
  Column: 'Column',
  Row: 'Row',
  Text: 'Text',
  Spacer: 'Spacer',
  LinearProgressIndicator: 'LinearProgressIndicator',
}));

jest.mock('@expo/ui/jetpack-compose/modifiers', () => ({
  fillMaxSize: jest.fn(() => ({})),
  fillMaxWidth: jest.fn(() => ({})),
  paddingAll: jest.fn(() => ({})),
  background: jest.fn(() => ({})),
  cornerRadius: jest.fn(() => ({})),
  height: jest.fn(() => ({})),
}));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    setPlaybackRate: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
  getAvailableVoicesAsync: jest.fn(() => Promise.resolve([])),
}));

jest.mock('expo-iap', () => ({
  initConnection: jest.fn(() => Promise.resolve(true)),
  endConnection: jest.fn(() => Promise.resolve()),
  fetchProducts: jest.fn(() => Promise.resolve([])),
  requestPurchase: jest.fn(() => Promise.resolve()),
  finishTransaction: jest.fn(() => Promise.resolve()),
  restorePurchases: jest.fn(() => Promise.resolve()),
  deepLinkToSubscriptions: jest.fn(() => Promise.resolve()),
  getAvailablePurchases: jest.fn(() => Promise.resolve([])),
  purchaseUpdatedListener: jest.fn(() => ({ remove: jest.fn() })),
  purchaseErrorListener: jest.fn(() => ({ remove: jest.fn() })),
}));
