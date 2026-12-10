/**
 * Choisit le store utilisé : le vrai (expo-iap) dans un build installé, le simulé dans Expo Go
 * et en développement quand le module natif manque. Une version publiée sans module d'achat
 * n'a pas de store : rien n'est alors vendu.
 */
import { requireOptionalNativeModule } from 'expo';

import { createExpoIapStore } from './expoIap';
import { createMockStore } from './mockStore';
import type { PremiumStore } from './store';

export { PREMIUM_PRODUCT_ID, type PremiumStore } from './store';

let store: PremiumStore | null | undefined;

export function getStore(): PremiumStore | null {
  if (store !== undefined) return store;
  // expo-iap ne cherche son module natif qu'au premier appel : on le teste avant, car dans Expo Go
  // l'import réussit mais chaque achat échouerait.
  if (requireOptionalNativeModule('ExpoIap')) store = createExpoIapStore(require('expo-iap'));
  else store = __DEV__ ? createMockStore() : null;
  return store;
}

/** Pour les tests : impose le store utilisé. */
export function setStore(next: PremiumStore | null): void {
  store = next;
}
