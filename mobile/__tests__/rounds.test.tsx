import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { entryModeLabel } from '../src/core/history';
import { targetMessage } from '../src/core/options';
import { countdownStart, entryRounds, entryStart, gameModeOf, roundsOf, shownScore } from '../src/core/rounds';
import { toggleSign } from '../src/core/scorePad';
import { createBackup, parseBackup } from '../src/core/shared';
import {
  addTeam,
  createItem,
  duplicateCounter,
  getAppData,
  removeTeam,
  resetMatch,
  restoreBackup,
  saveRound,
  scorePoint,
  setCountdown,
  setLowestWins,
  setScoreMode,
  setTargetScore,
  undoLastAction,
} from '../src/state/appData';
import { columnWidth, MIN_COLUMN } from '../src/ui/RoundTable';

const counter = () => getAppData().counters[0];
const scores = () => counter().teams.map(team => team.score);
const round = (...values: number[]) => Object.fromEntries(counter().teams.map((team, i) => [team.id, values[i]]));

function newSheet(teams = 2): string {
  const id = createItem('score', 'Belote', '');
  while (counter().teams.length < teams) addTeam(id);
  setScoreMode(id, 'rounds');
  return id;
}

beforeEach(() => {
  restoreBackup([], 'frappe');
});

describe('manches', () => {
  it('additionne, corrige, supprime et annule', () => {
    const id = newSheet();
    saveRound(id, null, round(92, 70));
    saveRound(id, null, round(-61, 101));
    expect(scores()).toEqual([31, 171]);

    saveRound(id, 1, round(61, 101));
    expect(scores()).toEqual([153, 171]);
    undoLastAction();
    expect(scores()).toEqual([31, 171]);
    expect(roundsOf(counter())).toHaveLength(2);

    saveRound(id, 0, null);
    expect(scores()).toEqual([-61, 101]);
  });

  it("garde les points marqués dans un autre mode, à l'aller comme au retour", () => {
    const id = createItem('score', 'Belote', '');
    scorePoint(id, counter().teams[0].id);
    setScoreMode(id, 'rounds');
    expect(scores()).toEqual([1, 0]);
    expect(roundsOf(counter())).toHaveLength(1);

    saveRound(id, null, round(10, 20));
    setScoreMode(id, 'tap');
    expect(gameModeOf(counter())).toBe('tap');
    scorePoint(id, counter().teams[1].id);
    setScoreMode(id, 'rounds');
    expect(scores()).toEqual([11, 21]);
    expect(roundsOf(counter())).toHaveLength(3);
  });

  it("annonce l'équipe la mieux placée quand plusieurs passent l'objectif", () => {
    const id = newSheet();
    setTargetScore(id, '100');
    expect(saveRound(id, null, round(90, 90))).toBeNull();
    expect(saveRound(id, null, round(20, 40))).toBe(counter().teams[1].id);
    expect(saveRound(id, null, round(20, 40))).toBeNull();
  });

  it("archive les manches, et l'annulation les rend", () => {
    const id = newSheet();
    saveRound(id, null, round(92, 70));
    setLowestWins(id, true);
    resetMatch(id);
    expect(scores()).toEqual([0, 0]);
    expect(roundsOf(counter())).toEqual([]);
    const entry = counter().history![0];
    expect(entryRounds(entry)).toEqual([[92, 70]]);
    expect(entryModeLabel(entry)).toBe('Manches');
    expect(entry.winners[0].name).toBe('Eux');

    undoLastAction();
    expect(scores()).toEqual([92, 70]);
    expect(roundsOf(counter())).toHaveLength(1);
  });

  it('suit les équipes ajoutées, supprimées et dupliquées', () => {
    const id = newSheet();
    saveRound(id, null, round(10, 20));
    addTeam(id);
    saveRound(id, null, round(1, 2, 3));
    expect(scores()).toEqual([11, 22, 3]);
    removeTeam(id, counter().teams[0].id);
    saveRound(id, null, round(5, 5));
    expect(scores()).toEqual([27, 8]);

    duplicateCounter(id);
    const copy = getAppData().counters[1];
    expect(gameModeOf(copy)).toBe('rounds');
    expect(roundsOf(copy)).toEqual([]);
  });

  it('survit à une sauvegarde, même abîmée', () => {
    const id = newSheet();
    saveRound(id, null, round(10, 20));
    const parsed = parseBackup(createBackup(getAppData().counters, 'frappe'));
    if (!parsed.ok) throw new Error('sauvegarde illisible');
    restoreBackup(parsed.counters, null);
    expect(roundsOf(counter())).toHaveLength(1);

    const [team] = counter().teams;
    restoreBackup([{ ...counter(), rounds: [null, { [team.id]: 'x' }, { [team.id]: 4 }] }], null);
    expect(roundsOf(counter())).toEqual([{}, {}, { [team.id]: 4 }]);
  });

  it('change le signe et garde des colonnes lisibles', () => {
    expect(toggleSign('')).toBe('-');
    expect(toggleSign('31')).toBe('-31');
    expect(toggleSign('-31')).toBe('31');
    expect(toggleSign('30+1')).toBe('-31');
    expect(columnWidth(330, 4)).toBe(78);
    expect(columnWidth(330, 8)).toBe(MIN_COLUMN);
  });
});

describe('écrans', () => {
  const keys = async (...labels: string[]) => {
    for (const label of labels) await fireEvent.press(screen.getByLabelText(label));
  };

  it('saisit une manche joueur par joueur, puis la corrige', async () => {
    const id = newSheet(3);
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });

    await fireEvent.press(screen.getByText('Manche 1'));
    await keys('9', '3', 'Équipe suivante', '3', '1', 'Changer le signe', 'Équipe suivante');
    expect(screen.getByText('Somme de la manche : 62')).toBeOnTheScreen();
    // Passer sans rien saisir vaut zéro.
    await keys('Valider');
    expect(scores()).toEqual([93, -31, 0]);
    expect(screen.getByText('Manche 2')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('round-1'));
    expect(screen.getByText('Corriger la manche 1')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('round-team-Eux'));
    await keys('5', 'Valider');
    expect(scores()).toEqual([93, 5, 0]);

    await fireEvent.press(screen.getByTestId('round-1'));
    await fireEvent.press(screen.getByText('Supprimer la manche'));
    expect(scores()).toEqual([0, 0, 0]);
    await act(() => undoLastAction());
    expect(scores()).toEqual([93, 5, 0]);
  });

  it('montre les manches dans le détail d’une partie', async () => {
    const id = newSheet();
    saveRound(id, null, round(92, 70));
    resetMatch(id);
    await renderRouter('src/app', { initialUrl: `/history/${id}/0` });
    expect(screen.getByLabelText('Manche 1, Nous 92, Eux 70')).toBeOnTheScreen();
  });

  it('se choisit dans les réglages du compteur', async () => {
    const id = createItem('score', 'Tarot', '');
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });
    await fireEvent.press(screen.getByLabelText('Réglages'));
    await fireEvent.press(screen.getByText('Manches'));
    expect(gameModeOf(counter())).toBe('rounds');
    await fireEvent.press(screen.getByText('Ajouter une équipe'));
    expect(counter().teams).toHaveLength(3);
  });
});

describe('décompte', () => {
  const left = () => counter().teams.map(team => shownScore(team.score, countdownStart(counter())));

  function darts(): string {
    const id = createItem('score', '', '', 'darts');
    setTargetScore(id, '301');
    return id;
  }

  it('descend à zéro pile, et ignore une manche qui dépasse', () => {
    const id = darts();
    expect(left()).toEqual([301, 301]);
    saveRound(id, null, round(180, 60));
    expect(left()).toEqual([121, 241]);
    // 122 pour 121 restants : dépassé, le score ne bouge pas.
    expect(saveRound(id, null, round(122, 60))).toBeNull();
    expect(left()).toEqual([121, 181]);
    expect(getAppData().leaders[id]).toBe(counter().teams[0].id);

    expect(saveRound(id, null, round(121, 0))).toBe(counter().teams[0].id);
    expect(left()).toEqual([0, 181]);
    expect(targetMessage(counter(), counter().teams[0])).toBe('Joueur 1 arrive à 0 !');

    // Corriger une manche ancienne rejuge les suivantes.
    saveRound(id, 0, round(179, 60));
    expect(left()).toEqual([0, 181]);
    expect(roundsOf(counter())).toHaveLength(3);

    resetMatch(id);
    const entry = counter().history![0];
    expect(entryStart(entry)).toBe(301);
    expect(entry.winners.map(w => w.name)).toEqual(['Joueur 1']);
    expect(left()).toEqual([301, 301]);
  });

  it('change de départ ou de sens en cours de partie sans perdre les manches', () => {
    const id = darts();
    saveRound(id, null, round(180, 60));
    setTargetScore(id, '501');
    expect(left()).toEqual([321, 441]);
    setCountdown(id, false);
    expect(left()).toEqual([180, 60]);
    setCountdown(id, true);
    setTargetScore(id, '');
    // Sans départ, pas de décompte.
    expect(left()).toEqual([180, 60]);
  });

  it('annonce le reste, puis le dépassement, pendant la saisie', async () => {
    const id = darts();
    setTargetScore(id, '101');
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });
    await fireEvent.press(screen.getByText('Manche 1'));
    await fireEvent.press(screen.getByText('Clavier'));
    await fireEvent.press(screen.getByLabelText('6'));
    await fireEvent.press(screen.getByLabelText('0'));
    expect(screen.getByText('reste 41')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('0'));
    expect(screen.getByText('dépassé')).toBeOnTheScreen();
  });

  it("s'active dans les réglages, avec un départ modifiable", async () => {
    const id = newSheet();
    await renderRouter('src/app', { initialUrl: `/counter/${id}` });
    await fireEvent.press(screen.getByLabelText('Réglages'));
    await fireEvent(screen.getByLabelText('Décompte'), 'valueChange', true);
    expect(left()).toEqual([501, 501]);
    await fireEvent.changeText(screen.getByLabelText('Score de départ'), '301');
    await fireEvent.press(screen.getByText('Terminé'));
    expect(left()).toEqual([301, 301]);
  });
});
