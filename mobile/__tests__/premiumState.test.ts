// L'état « premium » une fois l'offre en vente : achat, restauration, vérification au lancement,
// et effet sur les thèmes. Le store est simulé ; l'interrupteur est forcé sur « en vente ».
jest.mock('../src/core/premiumSwitch', () => ({ PREMIUM_THEMES_HIDDEN: false }));

import { isAvailableTheme } from '../src/core/availableThemes';
import { createBackup, DEFAULT_THEME_ID, parseBackup, THEME_STORAGE_KEY } from '../src/core/shared';
import { createMockStore, type MockStoreOptions } from '../src/purchases/mockStore';
import type { PremiumStore } from '../src/purchases/store';

const OWNED_KEY = 'tally-mobile-premium-v1';

/** Un lancement de l'app : modules neufs, mais le stockage de l'appareil est conservé d'un lancement à l'autre. */
function launch(store: PremiumStore) {
  let loaded!: {
    premium: typeof import('../src/state/premium');
    appData: typeof import('../src/state/appData');
  };
  jest.isolateModules(() => {
    (require('../src/purchases') as typeof import('../src/purchases')).setStore(store);
    loaded = {
      premium: require('../src/state/premium'),
      appData: require('../src/state/appData'),
    };
  });
  return loaded;
}

const mock = (options: MockStoreOptions = {}) => createMockStore({ delayMs: 0, ...options });

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('thèmes et premium', () => {
  it("n'ouvre un thème premium qu'à l'acheteur", () => {
    expect(isAvailableTheme('cosmos')).toBe(false);
    expect(isAvailableTheme('cosmos', false)).toBe(false);
    expect(isAvailableTheme('cosmos', true)).toBe(true);
    expect(isAvailableTheme('frappe')).toBe(true);
  });
});

describe('au lancement', () => {
  it('lit le prix et les achats du compte', async () => {
    const { premium } = launch(mock({ price: '2,99 €', owned: true }));

    await premium.startPremium();

    expect(premium.getPremium()).toMatchObject({ owned: true, price: '2,99 €', busy: 'idle' });
  });

  it("ne propose rien quand le store n'a pas le produit", async () => {
    const { premium } = launch(mock({ price: null }));

    await premium.startPremium();

    expect(premium.getPremium()).toMatchObject({ owned: false, price: null });
  });

  it('garde le premium acheté quand le store ne répond pas (hors ligne)', async () => {
    localStorage.setItem(OWNED_KEY, JSON.stringify({ owned: true }));
    const offline: PremiumStore = {
      ...mock(),
      checkOwned: () => Promise.reject(new Error('hors ligne')),
      loadPrice: () => Promise.reject(new Error('hors ligne')),
    };
    const { premium } = launch(offline);

    await premium.startPremium();

    expect(premium.getPremium().owned).toBe(true);
  });

  it("referme le premium quand l'achat n'existe plus (remboursement), et le thème premium avec lui", async () => {
    localStorage.setItem(OWNED_KEY, JSON.stringify({ owned: true }));
    localStorage.setItem(THEME_STORAGE_KEY, 'cosmos');
    const { premium, appData } = launch(mock({ owned: false }));
    expect(appData.getAppData().themeId).toBe('cosmos'); // gardé tant que l'achat est connu

    await premium.startPremium();

    expect(premium.getPremium().owned).toBe(false);
    expect(appData.getAppData().themeId).toBe(DEFAULT_THEME_ID);
    expect(JSON.parse(localStorage.getItem(OWNED_KEY)!)).toEqual({ owned: false });
  });

  it("revient au thème par défaut quand un thème premium est enregistré sans achat", () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'cosmos');

    const { appData } = launch(mock());

    expect(appData.getAppData().themeId).toBe(DEFAULT_THEME_ID);
  });

  it("débloque quand le store confirme un achat en différé (validation parentale)", async () => {
    let confirm = () => {};
    const store: PremiumStore = { ...mock(), onGranted: listener => ((confirm = listener), () => undefined) };
    const { premium } = launch(store);
    await premium.startPremium();
    expect(premium.getPremium().owned).toBe(false);

    confirm();

    expect(premium.getPremium().owned).toBe(true);
  });

  it("n'écoute qu'une fois, même si le lancement est demandé deux fois", async () => {
    const store = mock();
    const onGranted = jest.spyOn(store, 'onGranted');
    const { premium } = launch(store);

    await premium.startPremium();
    await premium.startPremium();

    expect(onGranted).toHaveBeenCalledTimes(1);
  });
});

describe('acheter', () => {
  it("débloque et retient l'achat, aussi après un nouveau lancement", async () => {
    const { premium } = launch(mock());

    await expect(premium.buyPremium()).resolves.toBe(true);

    expect(premium.getPremium()).toMatchObject({ owned: true, busy: 'idle', notice: null });
    expect(launch(mock({ owned: true })).premium.getPremium().owned).toBe(true);
  });

  it("ne dit rien quand l'utilisateur annule", async () => {
    const { premium } = launch(mock({ buyResult: 'cancelled' }));

    await expect(premium.buyPremium()).resolves.toBe(false);

    expect(premium.getPremium()).toMatchObject({ owned: false, busy: 'idle', notice: null });
  });

  it("annonce un achat en attente de validation, sans débloquer", async () => {
    const { premium } = launch(mock({ buyResult: 'pending' }));

    await premium.buyPremium();

    expect(premium.getPremium()).toMatchObject({ owned: false, notice: 'pending' });
  });

  it("annonce l'échec et peut réessayer", async () => {
    const { premium } = launch(mock({ buyResult: new Error('Réseau coupé') }));

    await expect(premium.buyPremium()).resolves.toBe(false);

    expect(premium.getPremium()).toMatchObject({ owned: false, busy: 'idle', notice: 'failed' });
  });

  it('ne lance pas deux achats à la fois', async () => {
    const store = mock();
    const buy = jest.spyOn(store, 'buy');
    const { premium } = launch(store);

    const first = premium.buyPremium();
    expect(premium.getPremium().busy).toBe('buying');
    await premium.buyPremium();
    await first;

    expect(buy).toHaveBeenCalledTimes(1);
  });
});

describe('restaurer mes achats', () => {
  it("retrouve l'achat fait sur un autre appareil", async () => {
    const { premium } = launch(mock({ owned: true }));

    await expect(premium.restorePremium()).resolves.toBe(true);

    expect(premium.getPremium()).toMatchObject({ owned: true, busy: 'idle', notice: 'restored' });
  });

  it("dit quand il n'y a rien à restaurer", async () => {
    const { premium } = launch(mock({ owned: false }));

    await expect(premium.restorePremium()).resolves.toBe(false);

    expect(premium.getPremium()).toMatchObject({ owned: false, notice: 'nothingToRestore' });
  });

  it("annonce l'échec quand le store ne répond pas", async () => {
    const { premium } = launch({ ...mock(), restore: () => Promise.reject(new Error('hors ligne')) });

    await premium.restorePremium();

    expect(premium.getPremium()).toMatchObject({ owned: false, busy: 'idle', notice: 'failed' });
  });

  it("efface le message d'une opération précédente", async () => {
    const { premium } = launch(mock({ owned: false }));
    await premium.restorePremium();

    premium.clearPremiumNotice();

    expect(premium.getPremium().notice).toBeNull();
  });
});

describe('sauvegardes importées', () => {
  const backupWith = (theme: string) => {
    const parsed = parseBackup(createBackup([], theme as never));
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed;
  };

  it("garde le thème premium d'une sauvegarde pour un acheteur", async () => {
    const { premium, appData } = launch(mock({ owned: true }));
    await premium.restorePremium();

    appData.restoreBackup([], backupWith('mercure').theme);

    expect(appData.getAppData().themeId).toBe('mercure');
  });

  it("ignore le thème premium d'une sauvegarde pour qui n'a pas acheté", () => {
    const { appData } = launch(mock());

    appData.restoreBackup([], backupWith('mercure').theme);

    expect(appData.getAppData().themeId).toBe(DEFAULT_THEME_ID);
  });
});
