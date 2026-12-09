import { AVAILABLE_THEME_IDS, AVAILABLE_THEMES, PREMIUM_THEMES_HIDDEN } from '../src/core/availableThemes';
import { boardLayout } from '../src/core/board';
import { rankScores, verdict } from '../src/core/history';
import { formatPadInput, pressKey, previewScore, type PadKey } from '../src/core/scorePad';
import { createBackup, DEFAULT_THEME_ID, parseBackup, STORAGE_KEY, THEME_STORAGE_KEY, THEMES } from '../src/core/shared';
import {
  createItem,
  getAppData,
  removePoint,
  resetMatch,
  restoreBackup,
  scorePoint,
  setScoreMode,
  setTargetScore,
  setTheme,
  toggleServing,
  undoLastAction,
} from '../src/state/appData';
import {
  getCountdown,
  loadCountdown,
  onCountdownFinish,
  pauseCountdown,
  startCountdown,
} from '../src/state/countdown';

const counterOf = (id: string) => getAppData().counters.find(c => c.id === id)!;

beforeEach(() => {
  jest.useFakeTimers();
  restoreBackup([], 'frappe');
});
afterEach(() => jest.useRealTimers());

describe('disposition des équipes', () => {
  const rows = (count: number) => {
    const layout = boardLayout(Array.from({ length: count }, (_, i) => i));
    return layout.kind === 'tiles' ? layout.rows : 'list';
  };

  it('empile 2 équipes, fait une grille pour 3-4, une liste au-delà', () => {
    expect(rows(2)).toEqual([[0], [1]]);
    expect(rows(3)).toEqual([[0, 1], [2]]);
    expect(rows(4)).toEqual([[0, 1], [2, 3]]);
    expect(rows(5)).toBe('list');
  });
});

describe('clavier du mode libre', () => {
  const type = (...keys: PadKey[]) => keys.reduce(pressKey, '');

  it('calcule à partir du score actuel ou fixe une valeur', () => {
    expect(previewScore(type('+', '5'), 12)).toBe(17);
    expect(previewScore(type('-', '3'), 12)).toBe(9);
    expect(previewScore(type('*', '2'), 12)).toBe(24);
    expect(previewScore(type('4', '0'), 12)).toBe(40);
    expect(previewScore(type('1', '0', '*', '3'), 12)).toBe(30);
  });

  it('ne change rien tant que la saisie est incomplète', () => {
    expect(previewScore('', 12)).toBe(12);
    expect(previewScore(type('+'), 12)).toBe(12);
  });

  it("remplace l'opérateur en fin de saisie et refuse une deuxième opération", () => {
    expect(type('5', '+', '-')).toBe('5-');
    expect(type('5', '+', '2', '*')).toBe('5+2');
    expect(type('+', '5', '+')).toBe('+5');
    expect(formatPadInput('10*3')).toBe('10 × 3');
  });
});

describe('scores', () => {
  it('compte, corrige, annule et désigne le leader', () => {
    const id = createItem('score', 'Pétanque', '');
    const [nous, eux] = counterOf(id).teams;

    scorePoint(id, eux.id);
    expect(getAppData().leaders[id]).toBe(eux.id);
    scorePoint(id, nous.id);
    // Égalité : l'équipe déjà en tête garde sa place.
    expect(getAppData().leaders[id]).toBe(eux.id);

    removePoint(id, eux.id);
    expect(counterOf(id).teams[1].score).toBe(0);
    undoLastAction();
    expect(counterOf(id).teams[1].score).toBe(1);
  });

  it("signale l'objectif au moment où il est franchi, une seule fois", () => {
    const id = createItem('score', 'Course', '');
    setTargetScore(id, '2');
    const team = counterOf(id).teams[0];
    expect(scorePoint(id, team.id)).toBe(false);
    expect(scorePoint(id, team.id)).toBe(true);
    expect(scorePoint(id, team.id)).toBe(false);
  });

  it("archive la partie à la réinitialisation, et « Annuler » la retire de l'historique", () => {
    const id = createItem('score', 'Belote', '');
    scorePoint(id, counterOf(id).teams[0].id);

    resetMatch(id);
    expect(counterOf(id).history).toHaveLength(1);
    expect(counterOf(id).teams[0].score).toBe(0);

    undoLastAction();
    expect(counterOf(id).history).toHaveLength(0);
    expect(counterOf(id).teams[0].score).toBe(1);
  });

  it("au tennis, « Annuler » rend aussi le service à l'équipe qui l'avait", () => {
    const id = createItem('score', 'Padel', '');
    setScoreMode(id, 'tennis');
    const [a] = counterOf(id).teams;
    toggleServing(id, a.id);
    for (let i = 0; i < 4; i++) scorePoint(id, a.id);
    expect(counterOf(id).teams[0].games).toBe(1);
    expect(counterOf(id).servingTeamId).not.toBe(a.id);

    undoLastAction();
    expect(counterOf(id).teams[0].points).toBe(3);
    expect(counterOf(id).servingTeamId).toBe(a.id);
  });

  it('enregistre les données sous la même clé que le site', () => {
    createItem('score', 'Persisté', '');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).counters[0].name).toBe('Persisté');
  });
});

describe('thème et sauvegarde', () => {
  it('recolore les équipes à la même place de la palette', () => {
    const id = createItem('score', 'Couleurs', '');
    const frappe = THEMES.find(t => t.id === 'frappe')!;
    const carnet = THEMES.find(t => t.id === 'carnet')!;
    const index = frappe.teamColors.indexOf(counterOf(id).teams[0].color);

    setTheme('carnet');
    expect(counterOf(id).teams[0].color).toBe(carnet.teamColors[index]);
  });

  it('relit sa propre sauvegarde, thème compris', () => {
    createItem('score', 'Voyage', '');
    createItem('timer', 'Sablier', '3');
    const text = createBackup(getAppData().counters, 'ardoise');
    restoreBackup([], 'frappe');

    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(restoreBackup(parsed.counters, parsed.theme)).toBe(2);
    expect(getAppData().themeId).toBe('ardoise');
    expect(getAppData().counters.map(c => c.name)).toEqual(['Voyage', 'Sablier']);
  });
});

// Ces tests ne valent que quand la restriction est active (PREMIUM_THEMES_HIDDEN).
const whenHidden = PREMIUM_THEMES_HIDDEN ? it : it.skip;

describe('thèmes gardés pour le premium', () => {
  it('propose tous les thèmes quand la restriction est levée', () => {
    if (PREMIUM_THEMES_HIDDEN) return;
    expect(AVAILABLE_THEMES).toHaveLength(12);
  });

  whenHidden('propose quatre thèmes, dont celui par défaut et le thème contraste', () => {
    expect(AVAILABLE_THEMES).toHaveLength(4);
    expect([...AVAILABLE_THEME_IDS].sort()).toEqual(AVAILABLE_THEMES.map(theme => theme.id).sort());
    expect(AVAILABLE_THEME_IDS).toEqual(expect.arrayContaining([DEFAULT_THEME_ID, 'contraste']));
  });

  whenHidden("garde le thème actuel quand une sauvegarde en porte un qui n'est pas proposé", () => {
    setTheme('ardoise');
    createItem('score', 'Voyage', '');
    const parsed = parseBackup(createBackup(getAppData().counters, 'cosmos'));
    if (!parsed.ok) throw new Error(parsed.error);

    expect(restoreBackup(parsed.counters, parsed.theme)).toBe(1);
    expect(getAppData().themeId).toBe('ardoise');
  });

  whenHidden("revient au thème par défaut quand le thème enregistré n'est pas proposé", () => {
    const stockage = globalThis.localStorage;
    try {
      jest.isolateModules(() => {
        // Un stockage neuf pour ce jeu de modules, où l'on simule une version d'essai qui offrait Cosmos.
        require('expo-sqlite/localStorage/install');
        localStorage.setItem(THEME_STORAGE_KEY, 'cosmos');
        const neuf = require('../src/state/appData') as typeof import('../src/state/appData');

        expect(neuf.getAppData().themeId).toBe(DEFAULT_THEME_ID);
        expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(DEFAULT_THEME_ID);
      });
    } finally {
      globalThis.localStorage = stockage;
    }
  });
});

describe('historique', () => {
  it("classe les ex æquo et rédige le verdict", () => {
    const entry = {
      date: new Date().toISOString(),
      winners: [],
      scores: [
        { name: 'Nous', color: '#000000', score: 3 },
        { name: 'Eux', color: '#ffffff', score: 7 },
      ],
    };
    expect(verdict(entry, rankScores(entry))).toBe("Victoire d'Eux avec 4 points d'avance");
  });
});

describe('minuteur', () => {
  const timer = (id: string) => {
    const counter = counterOf(id);
    if (counter.type !== 'timer') throw new Error('pas un minuteur');
    return counter;
  };

  it("ne gagne ni ne perd de temps avec les pauses, et prévient à la fin", () => {
    const id = createItem('timer', 'Pause café', '1');
    const finished = jest.fn();
    const unsubscribe = onCountdownFinish(finished);
    loadCountdown(timer(id));

    for (let i = 0; i < 10; i++) {
      startCountdown();
      jest.advanceTimersByTime(1500);
      pauseCountdown();
      jest.advanceTimersByTime(5000);
    }
    expect(getCountdown().remaining).toBe(45);

    startCountdown();
    jest.advanceTimersByTime(45_000);
    expect(getCountdown()).toMatchObject({ remaining: 0, running: false });
    expect(finished).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
