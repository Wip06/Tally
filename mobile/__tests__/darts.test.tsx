import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';

import { dartAt, RINGS, SECTORS } from '../src/core/darts';
import { createItem, getAppData, restoreBackup, setTargetScore } from '../src/state/appData';
import { setPref } from '../src/state/prefs';

const counter = () => getAppData().counters[0];

beforeEach(() => {
  restoreBackup([], 'frappe');
  setPref('dartboard', true);
});

/** Point au milieu d'un anneau, dans le secteur de `value`. */
function spot(value: (typeof SECTORS)[number], radius: number) {
  const angle = (SECTORS.indexOf(value) / 20) * 2 * Math.PI;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)] as const;
}
const TRIPLE = (RINGS.tripleIn + RINGS.tripleOut) / 2;
const DOUBLE = (RINGS.doubleIn + RINGS.edge) / 2;

describe('cible', () => {
  it.each(SECTORS)('compte simple, double et triple %d', value => {
    expect(dartAt(...spot(value, 0.3))).toMatchObject({ label: `${value}`, points: value });
    expect(dartAt(...spot(value, 0.75))).toMatchObject({ label: `${value}`, points: value });
    expect(dartAt(...spot(value, TRIPLE))).toMatchObject({ label: `T${value}`, points: value * 3 });
    expect(dartAt(...spot(value, DOUBLE))).toMatchObject({ label: `D${value}`, points: value * 2 });
  });

  it('suit la disposition réelle : 20 en haut, 6 à droite, 3 en bas, 11 à gauche', () => {
    expect([dartAt(0, -0.3), dartAt(0.3, 0), dartAt(0, 0.3), dartAt(-0.3, 0)].map(d => d.points)).toEqual([20, 6, 3, 11]);
  });

  it('distingue le centre, sa couronne et le bord', () => {
    expect([dartAt(0, 0), dartAt(0.13, 0), dartAt(0, 1.1)].map(d => d.points)).toEqual([50, 25, 0]);
  });
});

describe('saisie sur la cible', () => {
  const { width, height } = Dimensions.get('window');
  const size = Math.min(width - 40, height * 0.42);
  const hit = async ([x, y]: readonly [number, number]) => {
    const nativeEvent = { locationX: (x / 1.2 / 2 + 0.5) * size, locationY: (y / 1.2 / 2 + 0.5) * size };
    await fireEvent(screen.getByTestId('dartboard'), 'responderGrant', { nativeEvent });
    await fireEvent(screen.getByTestId('dartboard'), 'responderRelease', { nativeEvent });
  };

  it('additionne trois fléchettes par joueur et enregistre la manche', async () => {
    const id = createItem('score', '', '', 'darts');
    setTargetScore(id, '180');
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });
    await fireEvent.press(screen.getByText('Manche 1'));

    await hit(spot(20, TRIPLE));
    await hit(spot(5, DOUBLE));
    expect(screen.getByLabelText('Fléchette 1 : T20')).toBeOnTheScreen();
    expect(screen.getByText('reste 110')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Retirer la dernière fléchette'));
    expect(screen.getByText('reste 120')).toBeOnTheScreen();
    await hit(spot(20, TRIPLE));
    await hit(spot(20, TRIPLE));
    expect(screen.getByText('reste 0')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Équipe suivante'));
    expect(screen.getByLabelText('Fléchette 1 : à lancer')).toBeOnTheScreen();
    await hit([0, 0]);
    await fireEvent.press(screen.getByLabelText('Valider'));

    expect(counter().teams.map(team => team.score)).toEqual([180, 50]);
    expect(screen.getByText('Joueur 1 arrive à 0 !')).toBeOnTheScreen();
  });

  it('ne concerne que le décompte', async () => {
    const id = createItem('score', '', '', 'belote');
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });
    await fireEvent.press(screen.getByText('Manche 1'));
    expect(screen.queryByTestId('dartboard')).toBeNull();
    expect(screen.getByText('Somme de la manche : 0')).toBeOnTheScreen();
  });
});
