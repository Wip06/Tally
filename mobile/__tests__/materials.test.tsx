// La ligne d'essai des réglages n'existe que tant que l'offre est masquée.
jest.mock('../src/core/premiumSwitch', () => ({ PREMIUM_THEMES_HIDDEN: true }));

import { Skia } from '@shopify/react-native-skia';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { MATERIAL_IDS } from '../src/core/materials';
import { backSource, zoneSource } from '../src/core/materialShaders';
import { createItem, getAppData, restoreBackup, setTheme } from '../src/state/appData';
import { setMaterial } from '../src/state/material';
import { getTheme, state } from '../src/core/shared';
import { getPrefs, setPref } from '../src/state/prefs';

beforeEach(() => restoreBackup([], 'frappe'));
afterEach(() => act(() => setMaterial(null)));

it.each(MATERIAL_IDS)('la matière %s se compile, fond et zone', id => {
  expect(Skia.RuntimeEffect.Make(backSource(id))).not.toBeNull();
  expect(Skia.RuntimeEffect.Make(zoneSource(id))).not.toBeNull();
  expect(new Set(getTheme(id).teamColors).size).toBe(12);
});

it('habille l\'affichage sans toucher aux couleurs enregistrées', () => {
  createItem('score', '', '');
  const saved = state.counters[0].teams.map(team => team.color);
  setMaterial('soie');
  for (const team of getAppData().counters[0].teams) expect(getTheme('soie').teamColors).toContain(team.color);
  expect(state.counters[0].teams.map(team => team.color)).toEqual(saved);
  setMaterial(null);
  expect(getAppData().counters[0].teams.map(team => team.color)).toEqual(saved);
});

it('se choisit dans les réglages et s\'affiche en jeu', async () => {
  await renderRouter('src/app', { initialUrl: '/settings' });
  await fireEvent.press(screen.getByText('Kintsugi'));
  await screen.unmount();
  const id = createItem('score', '', '');
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  await fireEvent(screen.getByLabelText(/^Nous, /), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(getAppData().counters[0].teams[0].score).toBe(1);
});

it.each(MATERIAL_IDS)('le thème %s est une matière, sans passer par l\'essai, et suit le réglage du décor', async themeId => {
  const id = createItem('score', '', '');
  // `setTheme` ne filtre pas : un thème premium s'applique une fois acheté.
  setTheme(themeId);
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  type Node = ReturnType<typeof screen.getByTestId>;
  const walk = (node: Node): Node[] => [node, ...node.children.flatMap(child => (typeof child === 'string' ? [] : walk(child)))];
  for (const node of walk(screen.container).filter(n => typeof n.props.onLayout === 'function')) {
    await fireEvent(node, 'layout', { nativeEvent: { layout: { width: 180, height: 300 } } });
  }
  const drawn = (kind: string) => screen.queryAllByTestId(`material-${kind}`, { includeHiddenElements: true }).length;
  expect([drawn('back'), drawn('zone')]).toEqual([1, 2]);

  await act(() => setPref('backdrop', false));
  expect([drawn('back'), drawn('zone')]).toEqual([0, 0]);
  await act(() => {
    setPref('backdrop', true);
    setTheme('frappe');
  });
});

it('anime les cartes de l\'accueil à la couleur de l\'équipe en tête, et rien pour un thème gratuit', async () => {
  createItem('score', 'Belote', '');
  createItem('timer', 'Sablier', '3');
  const cards = () => screen.queryAllByTestId('card-material', { includeHiddenElements: true });
  await renderRouter('src/app', { initialUrl: '/' });
  expect(cards()).toHaveLength(0);
  await act(() => setTheme('kintsugi'));
  expect(cards()).toHaveLength(2);
  for (const card of cards()) await fireEvent(card, 'layout', { nativeEvent: { layout: { width: 350, height: 100 } } });
  expect(screen.queryAllByTestId('material-zone', { includeHiddenElements: true })).toHaveLength(2);
  await fireEvent(screen.getByText('Belote'), 'pressIn', { nativeEvent: { locationX: 20, locationY: 30 } });
  await fireEvent.press(screen.getByText('Belote'));
  expect(screen.getByLabelText(/^Nous, /)).toBeTruthy();
  await act(() => setTheme('frappe'));
});

it('s\'éteint dans les réglages en gardant le décor', async () => {
  setTheme('soie');
  await renderRouter('src/app', { initialUrl: '/settings' });
  await fireEvent(screen.getByLabelText('Effets animés'), 'valueChange', false);
  expect(getPrefs()).toMatchObject({ effects: false, backdrop: true });
  expect(screen.getByTestId('backdrop', { includeHiddenElements: true })).toBeTruthy();
  await act(() => {
    setPref('effects', true);
    setTheme('frappe');
  });
});
