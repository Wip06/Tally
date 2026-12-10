/**
 * Ce que l'app demande au store (App Store, Google Play). Une seule implémentation réelle (`expoIap.ts`),
 * plus une simulée pour le développement et les tests (`mockStore.ts`).
 */

/** Identifiant du produit « +1 Premium », à créer à l'identique dans App Store Connect et la Play Console. */
export const PREMIUM_PRODUCT_ID = 'com.wip06.plus1.premium';

/** `pending` : achat en attente (validation parentale, paiement différé) ; le store confirmera plus tard. */
export type BuyResult = 'purchased' | 'cancelled' | 'pending';

export interface PremiumStore {
  /** Prix localisé (« 2,99 € »), ou `null` quand le store ne propose pas le produit. Rejette si le store ne répond pas. */
  loadPrice(): Promise<string | null>;
  /** Le premium fait-il partie des achats du compte ? Rejette si le store ne répond pas. */
  checkOwned(): Promise<boolean>;
  /** Lance l'achat. Rejette en cas d'échec. */
  buy(): Promise<BuyResult>;
  /** Récupère les achats du compte (autre appareil, réinstallation), puis dit si le premium en fait partie. */
  restore(): Promise<boolean>;
  /** Le store confirme un achat hors d'un `buy` en cours (validation parentale, achat interrompu). */
  onGranted(listener: () => void): () => void;
}
