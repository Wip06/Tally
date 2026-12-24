import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { GAME_IDS, GAMES } from '../src/core/games';
import { lowestWins } from '../src/core/options';
import { gameModeOf } from '../src/core/rounds';
import { targetScoreOf } from '../src/core/shared';
import { createItem, getAppData, restoreBackup } from '../src/state/appData';

const counter = () => getAppData().counters[0];

beforeEach(() => {
  restoreBackup([], 'frappe');
});

it.each(GAME_IDS)('applique tous les réglages du modèle %s', id => {
  createItem('score', '', '', id);
  const model = GAMES[id];
  expect(gameModeOf(counter())).toBe(model.mode);
  expect(targetScoreOf(counter())).toBe(model.target);
  expect(lowestWins(counter())).toBe(model.lowestWins ?? false);
  expect(counter().teams).toHaveLength(model.count);
  expect(counter().teams[0].name).toBe(model.sides === 'teams' ? 'Nous' : 'Joueur 1');
  expect(new Set(counter().teams.map(team => team.color)).size).toBe(model.count);
});

it('crée une belote prête à jouer depuis le panneau', async () => {
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.press(screen.getByText('Belote'));
  expect(screen.getByText('Manches · 2 équipes')).toBeOnTheScreen();
  expect(screen.getByLabelText('Objectif de score').props.value).toBe('1000');
  await fireEvent.changeText(screen.getByLabelText('Objectif de score'), '501');
  await fireEvent.press(screen.getByText('Créer'));

  expect(targetScoreOf(counter())).toBe(501);
  expect(counter().name).toBe('Belote');
  expect(screen.getByText('Manche 1')).toBeOnTheScreen();
});

it('un minuteur ignore le modèle choisi avant de changer de type', async () => {
  await renderRouter('src/app', { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Créer mon premier compteur'));
  await fireEvent.press(screen.getByText('Tarot'));
  await fireEvent.press(screen.getByText('Minuteur'));
  expect(screen.queryByText('Tarot')).toBeNull();
  await fireEvent.press(screen.getByText('Créer'));
  expect(counter()).toMatchObject({ type: 'timer', name: 'Minuteur', teams: [] });
});
