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

// Skia tourne avec CanvasKit (voir jest.environment.js) ; seuls la vue native et les polices sont simulées.
jest.mock('@shopify/react-native-skia', () => {
  jest.mock('@shopify/react-native-skia/lib/commonjs/Platform', () => {
    const Noop = () => undefined;
    return {
      OS: 'web',
      PixelRatio: 1,
      requireNativeComponent: Noop,
      resolveAsset: Noop,
      findNodeHandle: Noop,
      NativeModules: Noop,
      View: Noop,
    };
  });
  return require('@shopify/react-native-skia/lib/commonjs/mock').Mock(globalThis.CanvasKit);
});

// Pas de vue native à photographier ni de feuille de partage sous Jest.
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn(() => Promise.resolve('file:///resultat.png')) }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(() => Promise.resolve()) }));

require('react-native-gesture-handler/jestSetup');
