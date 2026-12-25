// Tant que l'offre n'est pas en vente (PREMIUM_THEMES_HIDDEN), l'app publiée se comporte comme avant :
// aucun contact avec le store, aucun thème premium, même si un achat était mémorisé sur l'appareil.
jest.mock('../src/core/premiumSwitch', () => ({ PREMIUM_THEMES_HIDDEN: true }));

import { isAvailableTheme } from '../src/core/availableThemes';
import { buyPremium, restorePremium, startPremium } from '../src/state/premium';
import { setStore, type PremiumStore } from '../src/purchases';

describe('offre premium non mise en vente', () => {
  const store: jest.Mocked<PremiumStore> = {
    loadPrice: jest.fn(async () => '2,99 €'),
    checkOwned: jest.fn(async () => true),
    buy: jest.fn(async () => 'purchased' as const),
    restore: jest.fn(async () => true),
    onGranted: jest.fn((_listener: () => void) => () => undefined),
  };

  beforeEach(() => setStore(store));

  it('ne contacte jamais le store', async () => {
    await startPremium();
    expect(await buyPremium()).toBe(false);
    expect(await restorePremium()).toBe(false);

    for (const call of Object.values(store)) expect(call).not.toHaveBeenCalled();
  });

  it("n'ouvre aucun thème premium, même avec un achat mémorisé", () => {
    expect(isAvailableTheme('cosmos', true)).toBe(false);
    expect(isAvailableTheme('frappe', false)).toBe(true);
  });
});
