import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as Sharing from 'expo-sharing';

import { currentResult, resultBands, roundsFitImage } from '../src/core/result';
import { entryRounds } from '../src/core/rounds';
import { createItem, getAppData, resetMatch, restoreBackup, saveRound, scorePoint, setTargetScore, setTheme } from '../src/state/appData';

const counter = () => getAppData().counters[0];
const round = (...points: number[]) => Object.fromEntries(counter().teams.map((team, i) => [team.id, points[i]]));

beforeEach(() => {
  restoreBackup([], 'frappe');
  jest.clearAllMocks();
});

it('photographie la partie en cours comme elle sera archivée, sans rien enregistrer', () => {
  const id = createItem('score', '', '', 'hearts');
  expect(currentResult(counter())).toBeNull();
  saveRound(id, null, round(13, 0, 5, 8));
  const live = currentResult(counter())!;
  expect(counter().history ?? []).toHaveLength(0);
  expect(live.winners).toMatchObject([{ name: 'Joueur 2' }]);
  expect(entryRounds(live)).toEqual([[13, 0, 5, 8]]);

  resetMatch(id);
  const { date: _, ...archived } = counter().history![0];
  expect(live).toMatchObject(archived);
});

it('remplit exactement la hauteur, vainqueurs les plus hauts, ex æquo à égalité', () => {
  const id = createItem('score', '', '', 'tarot');
  saveRound(id, null, round(50, 50, -30, -70));
  const bands = resultBands(currentResult(counter())!);
  expect(bands.reduce((sum, band) => sum + band.share, 0)).toBeCloseTo(1);
  expect(bands.map(band => band.rank)).toEqual([1, 1, 3, 4]);
  expect(bands[0].share).toBe(bands[1].share);
  expect(bands[1].share).toBeGreaterThan(bands[2].share);
  expect(bands[2].share).toBeGreaterThan(bands[3].share);
});

it('le détail des manches est réservé aux parties qui tiennent sur l\'image', () => {
  const id = createItem('score', '', '', 'belote');
  for (let i = 0; i < 20; i++) saveRound(id, null, round(10, 5));
  expect(roundsFitImage(currentResult(counter())!)).toBe(true);
  saveRound(id, null, round(10, 5));
  expect(roundsFitImage(currentResult(counter())!)).toBe(false);
});

it('propose le partage à la fin de la partie, puis envoie l\'image', async () => {
  const id = createItem('score', 'Finale', '');
  setTargetScore(id, '1');
  await renderRouter('src/app', { initialUrl: `/counter/${id}` });
  expect(screen.queryByText('Partager')).toBeNull();
  await fireEvent(screen.getByLabelText(/^Nous, /), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  await fireEvent.press(screen.getByText('Partager'));
  expect(screen.getByText('Victoire')).toBeOnTheScreen();
  expect(screen.queryByText('Avec les manches')).toBeNull();
  await fireEvent.press(screen.getByText('Partager l’image'));
  await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///resultat.png', expect.objectContaining({ mimeType: 'image/png' })));
});

it('depuis l\'historique, aux couleurs du thème', async () => {
  const id = createItem('score', '', '', 'belote');
  saveRound(id, null, round(162, 0));
  resetMatch(id);
  setTheme('carnet');
  await renderRouter('src/app', { initialUrl: `/history/${id}/0` });
  await fireEvent.press(screen.getByLabelText('Partager le résultat'));
  await fireEvent.press(screen.getByText('Avec les manches'));
  const image = screen.getByLabelText('Résultat de Belote : Nous 162, Eux 0');
  expect(image).toHaveStyle({ backgroundColor: '#f7f8fb' });
});

it('un compteur sans objectif se partage dès le premier point', () => {
  const id = createItem('score', '', '');
  scorePoint(id, counter().teams[0].id);
  expect(currentResult(counter())?.scores.map(score => score.score)).toEqual([1, 0]);
});
