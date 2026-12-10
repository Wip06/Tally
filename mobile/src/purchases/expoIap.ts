/**
 * Achat « +1 Premium » avec expo-iap (StoreKit 2 sur iOS, Play Billing sur Android).
 * Un achat unique, non consommable : un seul produit, sans abonnement ni serveur.
 * Le module est reçu en paramètre pour pouvoir le remplacer dans les tests.
 */
import type * as ExpoIap from 'expo-iap';

import { PREMIUM_PRODUCT_ID, type BuyResult, type PremiumStore } from './store';

type Iap = typeof ExpoIap;

const USER_CANCELLED = 'user-cancelled';
const ALREADY_OWNED = 'already-owned';

export function createExpoIapStore(iap: Iap): PremiumStore {
  const grantListeners = new Set<() => void>();
  let connection: Promise<void> | null = null;
  let waiting: { resolve: (result: BuyResult) => void; reject: (error: Error) => void } | null = null;

  function settle(result: BuyResult): void {
    waiting?.resolve(result);
    waiting = null;
  }

  function granted(): void {
    settle('purchased');
    grantListeners.forEach(listener => listener());
  }

  function listen(): void {
    iap.purchaseUpdatedListener(async purchase => {
      if (purchase.productId !== PREMIUM_PRODUCT_ID) return;
      if (purchase.purchaseState === 'pending') {
        settle('pending');
        return;
      }
      if (purchase.purchaseState !== 'purchased') return;
      // Le déblocage ne dépend pas de la clôture : sans elle, iOS rejoue la transaction au prochain
      // lancement et Google rembourse au bout de 3 jours, mais l'acheteur a déjà son achat.
      granted();
      await iap.finishTransaction({ purchase, isConsumable: false }).catch(error => console.warn('Clôture impossible.', error));
    });
    iap.purchaseErrorListener(error => {
      const code = String(error.code);
      if (code === USER_CANCELLED) settle('cancelled');
      else if (code === ALREADY_OWNED) granted();
      else {
        waiting?.reject(new Error(error.message));
        waiting = null;
      }
    });
  }

  function connect(): Promise<void> {
    connection ??= iap
      .initConnection()
      .then(ok => {
        if (!ok) throw new Error('Store indisponible.');
        listen();
      })
      .catch(error => {
        connection = null; // Un prochain appel réessaiera.
        throw error;
      });
    return connection;
  }

  async function checkOwned(): Promise<boolean> {
    await connect();
    const owned = (await iap.getAvailablePurchases()).filter(
      purchase => purchase.productId === PREMIUM_PRODUCT_ID && purchase.purchaseState !== 'pending',
    );
    // Google rembourse un achat non « acquitté » au bout de 3 jours : on le clôt aussi à la lecture.
    for (const purchase of owned) {
      await iap.finishTransaction({ purchase, isConsumable: false }).catch(() => undefined);
    }
    return owned.length > 0;
  }

  return {
    async loadPrice() {
      await connect();
      const products = await iap.fetchProducts({ skus: [PREMIUM_PRODUCT_ID], type: 'in-app' });
      return products?.find(product => product.id === PREMIUM_PRODUCT_ID)?.displayPrice ?? null;
    },

    checkOwned,

    async buy() {
      await connect();
      // Le résultat arrive par les écouteurs : on l'attend après avoir lancé la demande.
      const result = new Promise<BuyResult>((resolve, reject) => {
        waiting = { resolve, reject };
      });
      try {
        await iap.requestPurchase({
          request: { apple: { sku: PREMIUM_PRODUCT_ID }, google: { skus: [PREMIUM_PRODUCT_ID] } },
          type: 'in-app',
        });
      } catch (error) {
        waiting = null;
        const code = String((error as { code?: unknown }).code);
        if (code === USER_CANCELLED) return 'cancelled';
        if (code === ALREADY_OWNED) return 'purchased';
        throw error;
      }
      return result;
    },

    async restore() {
      await connect();
      await iap.restorePurchases();
      return checkOwned();
    },

    onGranted(listener) {
      grantListeners.add(listener);
      // Branche l'écoute dès maintenant : un achat interrompu est rejoué dès la connexion.
      connect().catch(() => undefined);
      return () => {
        grantListeners.delete(listener);
      };
    },
  };
}
