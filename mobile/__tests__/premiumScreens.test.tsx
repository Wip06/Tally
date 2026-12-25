// Le parcours d'achat à travers les vrais écrans, une fois l'offre en vente (interrupteur forcé) et avec un store simulé.
jest.mock('../src/core/premiumSwitch', () => ({ PREMIUM_THEMES_HIDDEN: false }));

import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { createMockStore, type MockStoreOptions } from '../src/purchases/mockStore';
import { setStore } from '../src/purchases';
import type { PremiumStore } from '../src/purchases/store';
import { createBackup, parseBackup } from '../src/core/shared';
import { getAppData, restoreBackup, setTheme } from '../src/state/appData';
import { resetPremiumForTests } from '../src/state/premium';

const FREE_NAMES = ['Frappé', 'Carnet', 'Contraste', 'Ardoise'];
const PREMIUM_NAMES = ['Soie', 'Aurore', 'Encre', 'Kintsugi', 'Opale', 'Abysses', 'Braise', 'Cosmos', 'Néon', 'Mercure', 'Velours', 'Sakura', 'Brume', 'Manga', 'Village', 'Tokyo', 'Pixel'];

async function openSettingsWith(store: PremiumStore) {
  setStore(store);
  await renderRouter('src/app', { initialUrl: '/settings' });
}

const openSettings = (options: MockStoreOptions = {}) => openSettingsWith(createMockStore({ delayMs: 0, ...options }));

/** Un compte qui possède le premium sans que la vérification du lancement le voie : seule la restauration le retrouve. */
const foundByRestoreOnly = (): PremiumStore => ({ ...createMockStore({ delayMs: 0, owned: true }), checkOwned: async () => false });

beforeEach(() => {
  resetPremiumForTests();
  restoreBackup([], 'frappe');
});

describe('réglages', () => {
  it('montre tous les thèmes, les premium verrouillés', async () => {
    await openSettings();

    for (const name of ['Frappé', 'Carnet', 'Contraste', 'Ardoise']) {
      expect(screen.getByLabelText(name)).toBeTruthy();
      expect(screen.queryByLabelText(`${name}, verrouillé`)).toBeNull();
    }
    for (const name of PREMIUM_NAMES) expect(screen.getByLabelText(`${name}, verrouillé`)).toBeTruthy();
  });

  it('range les thèmes gratuits avant les premium, avec un intitulé pour chaque groupe', async () => {
    await openSettings();

    const themeButtons = screen
      .getAllByRole('button')
      .map(button => button.props.accessibilityLabel as string | undefined)
      .filter(label => [...FREE_NAMES, ...PREMIUM_NAMES].some(name => label?.startsWith(name)));

    expect(themeButtons).toEqual([...FREE_NAMES, ...PREMIUM_NAMES.map(name => `${name}, verrouillé`)]);
    expect(screen.getByText('Gratuits')).toBeTruthy();
    expect(screen.getByText('Premium')).toBeTruthy();
  });

  it("ouvre l'écran d'achat sur un thème verrouillé, sans l'appliquer", async () => {
    await openSettings({ price: '2,99 €' });

    await fireEvent.press(screen.getByLabelText('Cosmos, verrouillé'));

    expect(await screen.findByText('Débloquer pour 2,99 €')).toBeTruthy();
    expect(screen.getByTestId('theme-preview', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Restaurer mes achats')).toBeTruthy();
    expect(getAppData().themeId).toBe('frappe');
  });

  it("applique un thème gratuit directement, sans écran d'achat", async () => {
    await openSettings();

    await fireEvent.press(screen.getByText('Ardoise'));

    expect(getAppData().themeId).toBe('ardoise');
    expect(screen.queryByText('Débloquer pour 2,99 €')).toBeNull();
  });
});

describe("écran d'achat", () => {
  it("débloque à l'achat, puis applique le thème choisi", async () => {
    await openSettings({ price: '2,99 €' });
    await fireEvent.press(screen.getByLabelText('Mercure, verrouillé'));

    await fireEvent.press(await screen.findByText('Débloquer pour 2,99 €'));

    expect(await screen.findByText('Premium débloqué')).toBeTruthy();
    await fireEvent.press(screen.getByText('Utiliser Mercure'));
    expect(getAppData().themeId).toBe('mercure');
  });

  it('retrouve une matière achetée au lancement suivant, et dans une sauvegarde', async () => {
    await openSettings({ owned: true });
    setTheme('soie');
    expect(parseBackup(createBackup([], 'soie'))).toMatchObject({ ok: true, theme: 'soie' });
    jest.isolateModules(() => {
      const next = require('../src/state/appData') as typeof import('../src/state/appData');
      expect(next.getAppData().themeId).toBe('soie');
    });
  });

  it("garde l'écran et reste verrouillé quand l'utilisateur annule", async () => {
    await openSettings({ price: '2,99 €', buyResult: 'cancelled' });
    await fireEvent.press(screen.getByLabelText('Cosmos, verrouillé'));

    await fireEvent.press(await screen.findByText('Débloquer pour 2,99 €'));

    expect(await screen.findByText('Débloquer pour 2,99 €')).toBeTruthy();
    expect(screen.queryByText('Premium débloqué')).toBeNull();
    expect(getAppData().themeId).toBe('frappe');
  });

  it("explique un achat en attente et un échec, sans débloquer", async () => {
    await openSettings({ price: '2,99 €', buyResult: 'pending' });
    await fireEvent.press(screen.getByLabelText('Cosmos, verrouillé'));
    await fireEvent.press(await screen.findByText('Débloquer pour 2,99 €'));
    expect(await screen.findByText(/en attente de validation/)).toBeTruthy();

    resetPremiumForTests();
    setStore(createMockStore({ delayMs: 0, buyResult: new Error('Réseau coupé') }));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await fireEvent.press(screen.getByText('Débloquer pour 2,99 €'));
    expect(await screen.findByText(/L’opération a échoué/)).toBeTruthy();
    jest.restoreAllMocks();
  });

  it("propose de réessayer quand le store n'a pas le produit", async () => {
    await openSettings({ price: null });

    await fireEvent.press(screen.getByLabelText('Cosmos, verrouillé'));

    expect(await screen.findByText(/L’achat n’est pas disponible/)).toBeTruthy();
    expect(screen.getByText('Réessayer')).toBeTruthy();
    expect(screen.queryByText(/Débloquer pour/)).toBeNull();
  });

  it("retrouve un achat depuis l'écran d'achat", async () => {
    await openSettingsWith(foundByRestoreOnly());
    await fireEvent.press(screen.getByLabelText('Cosmos, verrouillé'));

    await fireEvent.press(await screen.findByText('Restaurer mes achats'));

    expect(await screen.findByText('Premium débloqué')).toBeTruthy();
    expect(screen.getByText('Utiliser Cosmos')).toBeTruthy();
  });
});

describe('restaurer mes achats depuis les réglages', () => {
  it('retrouve un achat, et ouvre alors les thèmes premium', async () => {
    await openSettingsWith(foundByRestoreOnly());

    await fireEvent.press(screen.getByText('Restaurer mes achats'));

    expect(await screen.findByText('Achat retrouvé. Merci !')).toBeTruthy();
    expect(screen.queryByLabelText('Cosmos, verrouillé')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Cosmos'));
    expect(getAppData().themeId).toBe('cosmos');
  });

  it("dit quand le compte n'a aucun achat", async () => {
    await openSettings({ owned: false });

    await fireEvent.press(screen.getByText('Restaurer mes achats'));

    expect(await screen.findByText('Aucun achat à restaurer sur ce compte.')).toBeTruthy();
    expect(screen.getByLabelText('Cosmos, verrouillé')).toBeTruthy();
  });
});
