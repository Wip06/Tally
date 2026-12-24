import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { usualPlayers } from '../src/core/players';
import { createItem, getAppData, renameTeam, resetMatch, restoreBackup, scorePoint } from '../src/state/appData';

const counters = () => getAppData().counters;

function game(name: string, ...players: string[]): string {
  const id = createItem('score', name, '');
  counters().find(c => c.id === id)!.teams.forEach((team, i) => players[i] && renameTeam(id, team.id, players[i]));
  return id;
}

beforeEach(() => {
  restoreBackup([], 'frappe');
});

it('propose les noms déjà utilisés, les plus fréquents d’abord, sans les noms par défaut', () => {
  const first = game('Belote', 'Léa', 'Tom');
  scorePoint(first, counters()[0].teams[1].id);
  resetMatch(first);
  // Léa est remplacée : l'historique s'en souvient.
  renameTeam(first, counters()[0].teams[0].id, 'Zoé');
  game('Tarot', 'tom ', 'Équipe 3');
  const here = game('Dés', 'ZOÉ');

  expect(usualPlayers(counters(), here)).toEqual(['Tom', 'Léa']);
});

it('ne propose rien tant que personne n’a de nom', async () => {
  const id = createItem('score', 'Belote', '', 'tarot');
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  await fireEvent.press(screen.getByLabelText('Joueur 1, 0'));
  expect(screen.getByText('Couleur')).toBeOnTheScreen();
  expect(screen.queryByText('Joueurs habituels')).toBeNull();
});

it('reprend un nom d’un toucher', async () => {
  game('Belote', 'Léa', 'Tom');
  const id = createItem('score', 'Pétanque', '');
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  await fireEvent.press(screen.getByLabelText("Modifier l'équipe Nous"));
  await fireEvent.press(screen.getByLabelText('Choisir Léa'));
  expect(counters()[1].teams[0].name).toBe('Léa');
  expect(screen.getByLabelText('Choisir Tom')).toBeOnTheScreen();
});
