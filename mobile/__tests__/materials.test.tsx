import { Skia } from '@shopify/react-native-skia';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { MATERIAL_IDS, MATERIALS } from '../src/core/materials';
import { backSource, zoneSource } from '../src/core/materialShaders';
import { createItem, getAppData, restoreBackup } from '../src/state/appData';
import { setMaterial } from '../src/state/material';
import { state } from '../src/core/shared';

beforeEach(() => restoreBackup([], 'frappe'));
afterEach(() => setMaterial(null));

it.each(MATERIAL_IDS)('la matière %s se compile, fond et zone', id => {
  expect(Skia.RuntimeEffect.Make(backSource(id))).not.toBeNull();
  expect(Skia.RuntimeEffect.Make(zoneSource(id))).not.toBeNull();
  expect(new Set(MATERIALS[id].teamColors).size).toBe(12);
});

it('habille l\'affichage sans toucher aux couleurs enregistrées', () => {
  createItem('score', '', '');
  const saved = state.counters[0].teams.map(team => team.color);
  setMaterial('soie');
  for (const team of getAppData().counters[0].teams) expect(MATERIALS.soie.teamColors).toContain(team.color);
  expect(state.counters[0].teams.map(team => team.color)).toEqual(saved);
  setMaterial(null);
  expect(getAppData().counters[0].teams.map(team => team.color)).toEqual(saved);
});

it('se choisit dans les réglages et s\'affiche en jeu', async () => {
  await renderRouter('src/app', { initialUrl: '/settings' });
  await fireEvent.press(screen.getByText('Kintsugi'));
  screen.unmount();
  const id = createItem('score', '', '');
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  await fireEvent(screen.getByLabelText(/^Nous, /), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(getAppData().counters[0].teams[0].score).toBe(1);
});
