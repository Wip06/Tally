// Parcours à travers les vrais écrans et le routeur. La reconnaissance native des gestes ne tourne
// pas sous Jest : on simule leurs événements, ou on passe par les actions d'accessibilité des zones.
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { PREMIUM_THEMES_HIDDEN } from '../src/core/availableThemes';
import { rankScores, standings, verdict } from '../src/core/history';
import {
  createItem,
  getAppData,
  restoreBackup,
  setLowestWins,
  setScoreMode,
  setStep,
  setTargetScore,
  setTheme,
} from '../src/state/appData';
import { THEMES, type ThemeId } from '../src/core/shared';
import { DEFAULT_PREFS, getPrefs, setPref, type Prefs } from '../src/state/prefs';
import { THEME_SCENES } from '../src/ui/scenes';

const counters = () => getAppData().counters;

async function openApp(url = '/') {
  await renderRouter('src/app', { initialUrl: url });
}

const zone = (name: string) => screen.getByLabelText(new RegExp(`^${name}, `));

async function zoneAction(name: string, actionName: 'activate' | 'decrement') {
  await fireEvent(zone(name), 'accessibilityAction', { nativeEvent: { actionName } });
}

/** Appuie sur un bouton de la dernière alerte affichée. */
async function answerAlert(text: string) {
  const [, , buttons] = jest.mocked(Alert.alert).mock.lastCall!;
  await act(() => buttons!.find(b => b.text === text)!.onPress?.());
}

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  restoreBackup([], 'frappe');
  for (const key of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) setPref(key, DEFAULT_PREFS[key]);
});
afterEach(() => jest.restoreAllMocks());

it("ne montre pas la suppression tant que la ligne n'est pas glissée", async () => {
  createItem('score', 'Belote', '');
  await openApp();

  expect(screen.getByLabelText('Supprimer Belote').parent).toHaveStyle({ opacity: 0 });
});

it('crée un compteur depuis un accueil vide et ouvre la partie', async () => {
  await openApp();
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Pétanque');
  await fireEvent.press(screen.getByText('Créer'));

  expect(counters().map(c => c.name)).toEqual(['Pétanque']);
  expect(zone('Nous')).toBeTruthy();
  expect(zone('Eux')).toBeTruthy();
});

it('marque, corrige, annule puis archive une partie', async () => {
  const id = createItem('score', 'Belote', '');
  await openApp(`/counter/${id}`);

  await zoneAction('Nous', 'activate');
  await zoneAction('Nous', 'activate');
  await zoneAction('Nous', 'decrement');
  expect(counters()[0].teams[0].score).toBe(1);
  expect(screen.getByText('EN TÊTE')).toBeTruthy();

  await fireEvent.press(screen.getByText('Annuler'));
  expect(counters()[0].teams[0].score).toBe(2);

  await fireEvent.press(screen.getByText('Réinitialiser'));
  await answerAlert('Réinitialiser');
  expect(counters()[0].teams[0].score).toBe(0);

  await fireEvent.press(screen.getByLabelText('Historique des parties'));
  await fireEvent.press(screen.getByText(/Nous \(2 - 0\)/));
  expect(screen.getByText("Victoire de Nous avec 2 points d'avance")).toBeTruthy();
});

it('ajoute au toucher et retire au glissement vers le bas, pas sur un petit mouvement', async () => {
  const id = createItem('score', 'Gestes', '');
  await openApp(`/counter/${id}`);
  const team = counters()[0].teams[0].id;
  const tap = () => act(() => fireGestureHandler(getByGestureTestId(`tap-${team}`)));
  const swipe = (translationY: number) =>
    act(() => fireGestureHandler(getByGestureTestId(`swipe-${team}`), [{ translationY: 20 }, { translationY }]));

  await tap();
  await tap();
  await swipe(25);
  expect(counters()[0].teams[0].score).toBe(2);
  await swipe(90);
  expect(counters()[0].teams[0].score).toBe(1);
});

it('supprime une équipe en la glissant vers la gauche, après confirmation', async () => {
  const id = createItem('score', 'Départ', '');
  await openApp(`/counter/${id}`);
  const [first, second] = counters()[0].teams.map(t => t.id);
  const swipe = (team: string, translationX: number) =>
    act(() => fireGestureHandler(getByGestureTestId(`delete-${team}`), [{ translationX: translationX / 4 }, { translationX }]));

  await swipe(first, -60); // trop court
  await swipe(first, 200); // vers la droite
  expect(Alert.alert).not.toHaveBeenCalled();

  await swipe(first, -200);
  await answerAlert('Annuler');
  expect(counters()[0].teams).toHaveLength(2);

  await swipe(first, -200);
  await answerAlert('Supprimer');
  expect(counters()[0].teams.map(t => t.id)).toEqual([second]);
});

it('saisit un score au clavier en mode libre', async () => {
  const id = createItem('score', 'Scrabble', '');
  setScoreMode(id, 'manual');
  await openApp(`/counter/${id}`);

  await zoneAction('Eux', 'activate');
  for (const key of ['+', '1', '5']) await fireEvent.press(screen.getByLabelText(key));
  expect(screen.getByTestId('pad-preview')).toHaveTextContent('0 → 15');
  await fireEvent.press(screen.getByLabelText('Valider'));

  expect(counters()[0].teams[1].score).toBe(15);
});

it('renomme, ajoute et supprime des équipes', async () => {
  const id = createItem('score', 'Uno', '');
  await openApp(`/counter/${id}`);

  await fireEvent.press(screen.getByText('Équipe'));
  expect(counters()[0].teams).toHaveLength(3);

  await fireEvent.press(screen.getByLabelText("Modifier l'équipe Nous"));
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Les Rouges');
  expect(counters()[0].teams[0].name).toBe('Les Rouges');

  await fireEvent.press(screen.getByText("Supprimer l'équipe"));
  await answerAlert('Supprimer');
  expect(counters()[0].teams.map(t => t.name)).toEqual(['Eux', 'Équipe 3']);
});

it("règle l'objectif et célèbre quand il est atteint", async () => {
  const id = createItem('score', 'Objectif', '');
  await openApp(`/counter/${id}`);

  await fireEvent.press(screen.getByLabelText('Réglages'));
  await fireEvent.changeText(screen.getByLabelText('Objectif de score'), '1');
  await fireEvent.press(screen.getByText('Terminé'));
  await zoneAction('Nous', 'activate');

  expect(screen.getByText("Nous atteint l'objectif !")).toBeTruthy();
  expect(screen.getByText('GAGNANT')).toBeTruthy();
});

it('affiche un minuteur sans équipe, puis avec', async () => {
  const id = createItem('timer', 'Sablier', '3');
  await openApp(`/counter/${id}`);

  expect(screen.getByText('03:00')).toBeTruthy();
  await fireEvent.press(screen.getByText('Équipe'));
  expect(zone('Équipe 1')).toBeTruthy();
});

(PREMIUM_THEMES_HIDDEN ? it : it.skip)('ne propose que les thèmes gratuits, les autres sont gardés pour le premium', async () => {
  await openApp('/settings');

  for (const name of ['Frappé', 'Carnet', 'Contraste', 'Ardoise']) expect(screen.getByText(name)).toBeTruthy();
  for (const name of ['Soie', 'Aurore', 'Encre', 'Kintsugi', 'Opale', 'Abysses', 'Braise', 'Feutre', 'Terrain', 'Arcade', 'Provence', 'Lagon', 'Sakura', 'Cosmos']) {
    // Par l'étiquette des thèmes : les matières à l'essai, visibles en développement, ont la leur.
    expect(screen.queryByLabelText(new RegExp(`^${name}`))).toBeNull();
  }
});

it('change de thème et restaure une sauvegarde du site', async () => {
  await openApp('/settings');

  await fireEvent.press(screen.getByText('Ardoise'));
  expect(getAppData().themeId).toBe('ardoise');

  await fireEvent.press(screen.getByText('Restaurer une sauvegarde…'));
  const backup = { app: 'tally', version: 1, theme: 'carnet', counters: [{ name: 'Depuis le site', teams: [] }] };
  await fireEvent.changeText(screen.getByLabelText('Colle ta sauvegarde ici'), JSON.stringify(backup));
  await fireEvent.press(screen.getByText('Restaurer'));

  expect(counters().map(c => c.name)).toEqual(['Depuis le site']);
  expect(getAppData().themeId).toBe('carnet');
});

it('compte par pas de 5', async () => {
  const id = createItem('score', 'Fléchettes', '');
  setStep(id, 5);
  await openApp(`/counter/${id}`);

  expect(screen.getByText('Toucher : +5 · Glisser en bas : −5 · Glisser à gauche : supprimer')).toBeTruthy();
  await zoneAction('Nous', 'activate');
  await zoneAction('Nous', 'activate');
  expect(screen.getByText('+5 pour Nous')).toBeTruthy();
  await zoneAction('Nous', 'decrement');
  expect(counters()[0].teams[0].score).toBe(5);
});

it('fait gagner le plus petit score, jusque dans l’historique', async () => {
  const id = createItem('score', 'Skyjo', '');
  setLowestWins(id, true);
  setTargetScore(id, '3');
  await openApp(`/counter/${id}`);

  await zoneAction('Nous', 'activate');
  expect(getAppData().leaders[id]).toBe(counters()[0].teams[1].id);
  await zoneAction('Nous', 'activate');
  await zoneAction('Nous', 'activate');
  expect(screen.getByText('Nous atteint la limite : Eux gagne !')).toBeTruthy();
  expect(screen.getAllByText('GAGNANT')).toHaveLength(1);

  await fireEvent.press(screen.getByText('Réinitialiser'));
  await answerAlert('Réinitialiser');
  const entry = counters()[0].history![0];
  expect(entry.winners.map(w => w.name)).toEqual(['Eux']);
  expect(rankScores(entry).map(s => s.score)).toEqual([0, 3]);
  expect(verdict(entry, rankScores(entry))).toBe("Victoire d'Eux avec 3 points d'avance");
});

it('propose les options dans les réglages du compteur et le duplique', async () => {
  const id = createItem('score', 'Belote', '');
  await openApp(`/counter/${id}`);
  await zoneAction('Nous', 'activate');

  await fireEvent.press(screen.getByLabelText('Réglages'));
  await fireEvent.press(screen.getByText('+10'));
  await fireEvent(screen.getByLabelText('Le plus petit score gagne'), 'valueChange', true);
  await fireEvent.press(screen.getByText('Dupliquer'));
  await act(() => jest.advanceTimersByTime(500));

  const [source, copy] = counters();
  expect(copy).toMatchObject({ name: 'Belote (copie)', step: 10, lowestWins: true });
  expect(copy.teams.map(t => [t.name, t.score])).toEqual([['Nous', 0], ['Eux', 0]]);
  expect(copy.teams[0].id).not.toBe(source.teams[0].id);
  expect(source.teams[0].score).toBe(1);
  expect(screen.getByText('Belote (copie)')).toBeTruthy();
});

it('tire au sort qui commence, et donne le service en tennis', async () => {
  const id = createItem('score', 'Padel', '');
  setScoreMode(id, 'tennis');
  await openApp(`/counter/${id}`);
  jest.spyOn(Math, 'random').mockReturnValue(0.9);

  await fireEvent.press(screen.getByLabelText('Tirer au sort qui commence'));

  expect(screen.getByText('Eux commence !')).toBeTruthy();
  expect(counters()[0].servingTeamId).toBe(counters()[0].teams[1].id);
});

it('retourne la zone du haut en face à face, gestes compris', async () => {
  const id = createItem('score', 'Duel', '');
  setPref('faceToFace', true);
  await openApp(`/counter/${id}`);
  const [top, bottom] = counters()[0].teams.map(t => t.id);
  const swipe = (translationY: number) =>
    act(() => fireGestureHandler(getByGestureTestId(`swipe-${top}`), [{ translationY: translationY / 4 }, { translationY }]));

  expect(screen.getByTestId(`zone-${top}`)).toHaveStyle({ transform: [{ rotate: '180deg' }] });
  expect(screen.getByTestId(`zone-${bottom}`)).not.toHaveStyle({ transform: [{ rotate: '180deg' }] });
  await swipe(90);
  expect(counters()[0].teams[0].score).toBe(0);
  await swipe(-90);
  expect(counters()[0].teams[0].score).toBe(-1);

  // Pour la personne d'en face, « sa » gauche est à droite de l'écran.
  await act(() => fireGestureHandler(getByGestureTestId(`delete-${top}`), [{ translationX: 50 }, { translationX: 200 }]));
  expect(Alert.alert).toHaveBeenLastCalledWith("Supprimer l'équipe", 'Supprimer l\'équipe "Nous" ?', expect.anything());
});

it('enregistre les préférences et les applique', async () => {
  const id = createItem('score', 'Calme', '');
  await openApp('/settings');
  await fireEvent(screen.getByLabelText("Aide à l'écran"), 'valueChange', false);
  await fireEvent(screen.getByLabelText('Décor de fond'), 'valueChange', false);

  expect(getPrefs()).toMatchObject({ hints: false, backdrop: false, haptics: true });
  expect(screen.queryByTestId('backdrop', { includeHiddenElements: true })).toBeNull();

  await openApp(`/counter/${id}`);
  expect(screen.queryByText(/^Toucher : \+1/)).toBeNull();
});

it('dessine le décor de chaque thème qui en a un', async () => {
  await openApp('/settings');
  for (const theme of THEMES) {
    await act(() => setTheme(theme.id));
    const backdrop = screen.queryByTestId('backdrop', { includeHiddenElements: true });
    if (theme.id === 'contraste') {
      expect(backdrop).toBeNull();
      continue;
    }
    await fireEvent(backdrop!, 'layout', { nativeEvent: { layout: { width: 390, height: 844 } } });
  }
});

it('habille les zones d’équipe de chaque thème premium, en tuile comme en ligne', async () => {
  const id = createItem('score', 'Habits', '');
  await openApp(`/counter/${id}`);
  const zoneId = `zone-${counters()[0].teams[0].id}`;
  type Node = ReturnType<typeof screen.getByTestId>;
  const walk = (node: Node): Node[] => [node, ...node.children.flatMap(child => (typeof child === 'string' ? [] : walk(child)))];
  const svgIn = (node: Node) => walk(node).filter(n => n.type === 'RNSVGSvgView').length;
  // Les icônes de la zone (crayon du nom…) sont aussi des SVG : l'habillage en ajoute un.
  const plain = svgIn(screen.getByTestId(zoneId));

  for (const themeId of Object.keys(THEME_SCENES) as ThemeId[]) {
    await act(() => setTheme(themeId));
    for (const layout of [{ width: 180, height: 420 }, { width: 360, height: 116 }]) {
      // Donne une taille à tout ce qui la mesure : le décor de fond et les zones.
      const measured = walk(screen.container).filter(n => typeof n.props.onLayout === 'function');
      for (const node of measured) await fireEvent(node, 'layout', { nativeEvent: { layout } });
      expect([themeId, svgIn(screen.getByTestId(zoneId))]).toEqual([themeId, plain + 1]);
    }
  }
});

it('résume les victoires dans un palmarès', async () => {
  const id = createItem('score', 'Revanche', '');
  await openApp(`/counter/${id}`);
  for (const winner of ['Nous', 'Nous', 'Eux']) {
    await zoneAction(winner, 'activate');
    await fireEvent.press(screen.getByText('Réinitialiser'));
    await answerAlert('Réinitialiser');
  }

  expect(standings(counters()[0].history!).map(s => [s.name, s.wins])).toEqual([['Nous', 2], ['Eux', 1]]);
  await fireEvent.press(screen.getByLabelText('Historique des parties'));
  expect(screen.getByText('Palmarès · 3 parties')).toBeTruthy();
  expect(screen.getByLabelText('Nous : 2 victoires sur 3 parties')).toBeTruthy();
});
