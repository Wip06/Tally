/**
 * Store simulé, sans réseau ni compte : dans Expo Go (où le module d'achat n'existe pas) et dans les tests.
 * L'achat réussit après un court délai, et l'état n'est gardé qu'en mémoire.
 */
import type { BuyResult, PremiumStore } from './store';

export interface MockStoreOptions {
  price?: string | null;
  owned?: boolean;
  /** Résultat du prochain achat ; `Error` pour simuler un échec. */
  buyResult?: BuyResult | Error;
  delayMs?: number;
}

export function createMockStore(options: MockStoreOptions = {}): PremiumStore & { owned: boolean } {
  const { price = '2,99 €', buyResult = 'purchased', delayMs = 400 } = options;
  const listeners = new Set<() => void>();
  const wait = () => new Promise<void>(resolve => setTimeout(resolve, delayMs));
  const store = {
    owned: options.owned ?? false,
    async loadPrice() {
      await wait();
      return price;
    },
    async checkOwned() {
      return store.owned;
    },
    async buy(): Promise<BuyResult> {
      await wait();
      if (buyResult instanceof Error) throw buyResult;
      if (buyResult === 'purchased') store.owned = true;
      return buyResult;
    },
    async restore() {
      await wait();
      return store.owned;
    },
    onGranted(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return store;
}
