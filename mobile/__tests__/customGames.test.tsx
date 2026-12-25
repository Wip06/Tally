import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { readCustomGame } from '../src/core/games';
import { lowestWins, stepOf } from '../src/core/options';
import { gameModeOf } from '../src/core/rounds';
import { parseBackup, targetScoreOf } from '../src/core/shared';
import { createItem, getAppData, restoreBackup } from '../src/state/appData';
import { getHiddenGames, setGameHidden } from '../src/state/hiddenGames';
import { createFullBackup, deleteCustomGame, getCustomGames, restoreCustomGames, saveCustomGame } from '../src/state/customGames';

const counter = () => getAppData().counters[0];
const base = { name: 'Skyjo', mode: 'rounds', sides: 'players', count: 3, target: 100, lowestWins: true } as const;

beforeEach(() => {
  restoreBackup([], 'frappe');
  getCustomGames().forEach(game => deleteCustomGame(game.id));
  getHiddenGames().forEach(id => setGameHidden(id, false));
});

it('crée un modèle depuis le panneau, puis un compteur avec ses réglages', async () => {
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.press(screen.getByText('Nouveau modèle'));

  // Sans nom, rien n'est enregistré.
  await fireEvent.press(screen.getByText('Enregistrer le modèle'));
  expect(screen.getByText('Donne un nom à ton modèle.')).toBeOnTheScreen();
  expect(getCustomGames()).toHaveLength(0);

  await fireEvent.changeText(screen.getByLabelText('Nom du jeu'), 'Mölkky');
  await fireEvent.press(screen.getByLabelText('Un de plus'));
  await fireEvent.changeText(screen.getByLabelText('Objectif de score'), '50');
  await fireEvent.press(screen.getByText('Enregistrer le modèle'));

  // De retour à la création, avec le nouveau modèle choisi.
  expect(screen.getByText('Manches · 3 joueurs')).toBeOnTheScreen();
  expect(screen.getByLabelText('Objectif de score').props.value).toBe('50');
  await fireEvent.press(screen.getByText('Créer'));
  expect(counter().name).toBe('Mölkky');
  expect(counter().teams.map(team => team.name)).toEqual(['Joueur 1', 'Joueur 2', 'Joueur 3']);
  expect(targetScoreOf(counter())).toBe(50);
});

it('modifie puis supprime un modèle', async () => {
  saveCustomGame(base);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => buttons?.[1].onPress?.());
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.press(screen.getByText('Skyjo'));
  await fireEvent.press(screen.getByText('Modifier le modèle'));
  await fireEvent.changeText(screen.getByLabelText('Nom du jeu'), 'Golf');
  await fireEvent.press(screen.getByText('Enregistrer le modèle'));
  expect(getCustomGames()).toMatchObject([{ ...base, name: 'Golf' }]);

  await fireEvent.press(screen.getByText('Modifier le modèle'));
  await fireEvent.press(screen.getByText('Supprimer le modèle'));
  expect(getCustomGames()).toHaveLength(0);
  expect(screen.queryByText('Golf')).toBeNull();
  expect(screen.getByText('Belote')).toBeOnTheScreen();
  alert.mockRestore();
});

/** Répond aux alertes successives en touchant les boutons nommés. */
function answerAlerts(...labels: string[]) {
  return jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    const label = labels.shift();
    const button = buttons?.find(({ text }) => text === label);
    if (!button) throw new Error(`Bouton absent : ${label}`);
    button.onPress?.();
  });
}

it('modifie et supprime un modèle par appui long', async () => {
  saveCustomGame(base);
  const alert = answerAlerts('Modifier', 'Supprimer', 'Supprimer');
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent(screen.getByText('Skyjo'), 'longPress');
  await fireEvent.changeText(screen.getByLabelText('Nom du jeu'), 'Golf');
  await fireEvent.press(screen.getByText('Enregistrer le modèle'));

  await fireEvent(screen.getByText('Golf'), 'longPress');
  expect(alert).toHaveBeenCalledTimes(3);
  expect(getCustomGames()).toHaveLength(0);
  expect(screen.queryByText('Golf')).toBeNull();
  // Le modèle supprimé était choisi : retour à « Autre ».
  expect(screen.queryByLabelText('Objectif de score')).toBeNull();
  alert.mockRestore();
});

it('masque un modèle fourni par appui long', async () => {
  const alert = answerAlerts('Masquer');
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.press(screen.getByText('Belote'));
  await fireEvent(screen.getByText('Belote'), 'longPress');
  expect(getHiddenGames()).toEqual(['belote']);
  expect(screen.queryByText('Belote')).toBeNull();
  expect(screen.queryByLabelText('Objectif de score')).toBeNull();
  expect(screen.getByText('Tarot')).toBeOnTheScreen();
  alert.mockRestore();
});

it('réaffiche un modèle masqué depuis les réglages', async () => {
  setGameHidden('belote', true);
  await renderRouter('src/app', { initialUrl: '/settings' });
  await fireEvent.press(screen.getByText('Réafficher Belote'));
  expect(getHiddenGames()).toHaveLength(0);
  expect(screen.queryByText('Jeux masqués')).toBeNull();
});

it('applique tous les réglages, et le compteur survit à son modèle', () => {
  const game = saveCustomGame({ name: 'Cornhole', mode: 'tap', sides: 'teams', count: 3, target: 21, step: 5, lowestWins: true })!;
  createItem('score', '', '', game);
  deleteCustomGame(game.id);
  expect(gameModeOf(counter())).toBe('tap');
  expect(stepOf(counter())).toBe(5);
  expect(lowestWins(counter())).toBe(true);
  expect(counter().teams.map(team => team.name)).toEqual(['Nous', 'Eux', 'Équipe 3']);
});

it('écarte les réglages incohérents et les données abîmées', () => {
  const read = (value: object) => readCustomGame({ id: 'g1', ...base, ...value });
  expect(read({ mode: 'tennis', count: 6 })).toMatchObject({ count: 2, target: null, lowestWins: false });
  expect(read({ countdown: true, target: null })).toMatchObject({ target: 501, lowestWins: false });
  expect(read({ mode: 'tap', countdown: true, step: 7 })).toMatchObject({ countdown: false, step: 1 });
  expect(read({ count: 99 })?.count).toBe(12);
  expect(read({ count: Number.NaN, target: -4 })).toMatchObject({ count: 2, target: null });
  for (const bad of [{ name: '  ' }, { mode: 'autre' }, { id: 3 }]) expect(read(bad)).toBeNull();
  expect(readCustomGame(null)).toBeNull();
});

it('voyage avec la sauvegarde, sans effacer les modèles présents ni créer de doublon', () => {
  saveCustomGame(base);
  const text = createFullBackup([], 'frappe');
  expect(parseBackup(text).ok).toBe(true);
  deleteCustomGame(getCustomGames()[0].id);
  saveCustomGame({ ...base, name: 'Local' });
  restoreCustomGames(text);
  restoreCustomGames(text);
  restoreCustomGames('{"counters":[]}');
  expect(getCustomGames().map(game => game.name)).toEqual(['Local', 'Skyjo']);
});
