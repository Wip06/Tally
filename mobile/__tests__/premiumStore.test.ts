// La connexion à expo-iap, avec un faux module d'achat : ce que l'app demande au store et comment
// elle comprend ses réponses (événements d'achat, annulation, attente, échec).
import { createExpoIapStore } from '../src/purchases/expoIap';
import { PREMIUM_PRODUCT_ID } from '../src/purchases/store';

interface FakePurchase {
  productId: string;
  purchaseState: 'purchased' | 'pending' | 'unknown';
}

const purchased: FakePurchase = { productId: PREMIUM_PRODUCT_ID, purchaseState: 'purchased' };

function fakeIap(overrides: Record<string, unknown> = {}) {
  const handlers: {
    updated: (purchase: FakePurchase) => void;
    failed: (error: { code: string; message: string }) => void;
  } = { updated: () => undefined, failed: () => undefined };
  const mocks = {
    initConnection: jest.fn(async () => true),
    purchaseUpdatedListener: jest.fn((listener: typeof handlers.updated) => {
      handlers.updated = listener;
      return { remove: jest.fn() };
    }),
    purchaseErrorListener: jest.fn((listener: typeof handlers.failed) => {
      handlers.failed = listener;
      return { remove: jest.fn() };
    }),
    fetchProducts: jest.fn(async () => [{ id: PREMIUM_PRODUCT_ID, displayPrice: '2,99 €' }]),
    getAvailablePurchases: jest.fn(async (): Promise<FakePurchase[]> => []),
    finishTransaction: jest.fn(async () => undefined),
    requestPurchase: jest.fn(async () => undefined),
    restorePurchases: jest.fn(async () => undefined),
    ...overrides,
  };
  return { store: createExpoIapStore(mocks as never), mocks, handlers };
}

/** Le store répond à la demande d'achat, comme le fait la vraie feuille de paiement. */
function answerWith(event: (handlers: ReturnType<typeof fakeIap>['handlers']) => void) {
  const iap = fakeIap();
  iap.mocks.requestPurchase.mockImplementation(async () => {
    await Promise.resolve();
    event(iap.handlers);
  });
  return iap;
}

describe('prix', () => {
  it('lit le prix localisé du produit', async () => {
    const { store, mocks } = fakeIap();

    await expect(store.loadPrice()).resolves.toBe('2,99 €');
    expect(mocks.fetchProducts).toHaveBeenCalledWith({ skus: [PREMIUM_PRODUCT_ID], type: 'in-app' });
  });

  it("n'a pas de prix quand le store ne connaît pas le produit", async () => {
    await expect(fakeIap({ fetchProducts: jest.fn(async () => []) }).store.loadPrice()).resolves.toBeNull();
    await expect(fakeIap({ fetchProducts: jest.fn(async () => null) }).store.loadPrice()).resolves.toBeNull();
  });

  it('refuse quand le store est indisponible, puis réessaie à la demande suivante', async () => {
    const initConnection = jest.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const { store } = fakeIap({ initConnection });

    await expect(store.loadPrice()).rejects.toThrow();
    await expect(store.loadPrice()).resolves.toBe('2,99 €');
  });
});

describe('achat', () => {
  it("attend la confirmation du store, puis clôt l'achat et prévient", async () => {
    const { store, mocks } = answerWith(({ updated }) => updated(purchased));
    const granted = jest.fn();
    store.onGranted(granted);

    await expect(store.buy()).resolves.toBe('purchased');

    expect(mocks.requestPurchase).toHaveBeenCalledWith({
      request: { apple: { sku: PREMIUM_PRODUCT_ID }, google: { skus: [PREMIUM_PRODUCT_ID] } },
      type: 'in-app',
    });
    expect(mocks.finishTransaction).toHaveBeenCalledWith({ purchase: purchased, isConsumable: false });
    expect(granted).toHaveBeenCalledTimes(1);
  });

  it("débloque même si la clôture de l'achat échoue", async () => {
    const iap = answerWith(({ updated }) => updated(purchased));
    iap.mocks.finishTransaction.mockRejectedValue(new Error('hors ligne'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(iap.store.buy()).resolves.toBe('purchased');
    jest.restoreAllMocks();
  });

  it("comprend l'annulation, qu'elle arrive par événement ou par rejet", async () => {
    const byEvent = answerWith(({ failed }) => failed({ code: 'user-cancelled', message: 'annulé' }));
    await expect(byEvent.store.buy()).resolves.toBe('cancelled');

    const byRejection = fakeIap();
    byRejection.mocks.requestPurchase.mockRejectedValue({ code: 'user-cancelled', message: 'annulé' });
    await expect(byRejection.store.buy()).resolves.toBe('cancelled');
  });

  it("signale un achat en attente de validation, puis le débloque quand le store le confirme", async () => {
    const { store, handlers } = answerWith(({ updated }) => updated({ ...purchased, purchaseState: 'pending' }));
    const granted = jest.fn();
    store.onGranted(granted);

    await expect(store.buy()).resolves.toBe('pending');
    expect(granted).not.toHaveBeenCalled();

    handlers.updated(purchased);
    expect(granted).toHaveBeenCalledTimes(1);
  });

  it("remonte l'échec du store", async () => {
    const { store } = answerWith(({ failed }) => failed({ code: 'network-error', message: 'Réseau coupé' }));

    await expect(store.buy()).rejects.toThrow('Réseau coupé');
  });

  it('considère un produit déjà possédé comme acheté', async () => {
    const { store } = answerWith(({ failed }) => failed({ code: 'already-owned', message: 'déjà acheté' }));

    await expect(store.buy()).resolves.toBe('purchased');
  });

  it("ignore les achats d'un autre produit", async () => {
    const { store, handlers, mocks } = fakeIap();
    const granted = jest.fn();
    store.onGranted(granted);
    await store.loadPrice(); // ouvre la connexion et branche les écouteurs

    handlers.updated({ productId: 'autre.produit', purchaseState: 'purchased' });

    expect(granted).not.toHaveBeenCalled();
    expect(mocks.finishTransaction).not.toHaveBeenCalled();
  });
});

describe('achats du compte', () => {
  it('reconnaît le premium parmi les achats, et clôt celui que Google attend encore', async () => {
    const { store, mocks } = fakeIap({ getAvailablePurchases: jest.fn(async () => [purchased]) });

    await expect(store.checkOwned()).resolves.toBe(true);
    expect(mocks.finishTransaction).toHaveBeenCalledWith({ purchase: purchased, isConsumable: false });
  });

  it("ne compte ni les autres produits ni un achat en attente", async () => {
    const others: FakePurchase[] = [
      { productId: 'autre.produit', purchaseState: 'purchased' },
      { productId: PREMIUM_PRODUCT_ID, purchaseState: 'pending' },
    ];

    await expect(fakeIap({ getAvailablePurchases: jest.fn(async () => others) }).store.checkOwned()).resolves.toBe(false);
    await expect(fakeIap().store.checkOwned()).resolves.toBe(false);
  });

  it('rejette quand le store ne répond pas, pour ne pas fermer un premium par erreur', async () => {
    const { store } = fakeIap({ getAvailablePurchases: jest.fn().mockRejectedValue(new Error('hors ligne')) });

    await expect(store.checkOwned()).rejects.toThrow('hors ligne');
  });

  it('restaure les achats du compte, puis dit si le premium en fait partie', async () => {
    const found = fakeIap({ getAvailablePurchases: jest.fn(async () => [purchased]) });
    await expect(found.store.restore()).resolves.toBe(true);
    expect(found.mocks.restorePurchases).toHaveBeenCalledTimes(1);

    const none = fakeIap();
    await expect(none.store.restore()).resolves.toBe(false);
    expect(none.mocks.restorePurchases).toHaveBeenCalledTimes(1);
  });
});
