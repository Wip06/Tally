// SQLite n'existe pas sous Jest : un localStorage en mémoire suffit à la logique partagée.
jest.mock('expo-sqlite/localStorage/install', () => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    clear: () => values.clear(),
  };
  return {};
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Rigid: 'rigid', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success' },
}));

// Ni anti-veille ni accéléromètre sous Jest ; les tests des dés remplacent ces réponses au besoin.
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

jest.mock('expo-sensors', () => ({
  Accelerometer: {
    isAvailableAsync: jest.fn(() => Promise.resolve(false)),
    setUpdateInterval: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

// Les tests lisent les textes français ; english.test.tsx remplace cette langue.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'fr', languageTag: 'fr-FR' }],
}));

require('react-native-gesture-handler/jestSetup');
