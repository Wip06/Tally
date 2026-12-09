// L'app sur un téléphone en anglais (ou dans toute autre langue que le français).
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { layoutText } from '../src/core/dice/glyphs';
import { DIE_KINDS, summarize } from '../src/core/dice/kinds';
import { formatDuration, rankScores, verdict } from '../src/core/history';
import { backupError, themeText } from '../src/core/localized';
import { parseBackup, THEMES, type HistoryEntry } from '../src/core/shared';
import { lang, t } from '../src/i18n';
import { fr } from '../src/i18n/fr';
import { addTeam, createItem, duplicateCounter, getAppData, restoreBackup, scorePoint } from '../src/state/appData';

// Une langue que l'app ne parle pas : elle doit se rabattre sur l'anglais.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'de', languageTag: 'de-DE' }],
}));

const counters = () => getAppData().counters;

beforeEach(() => restoreBackup([], 'frappe'));

it('parle anglais dans toute autre langue que le français', () => {
  expect(lang).toBe('en');
});

it('donne des noms par défaut en anglais', async () => {
  const id = createItem('score', '  ', '');
  addTeam(id);
  createItem('timer', '', '3');
  duplicateCounter(id);

  expect(counters().map(c => c.name)).toEqual(['Untitled counter', 'Timer', 'Untitled counter (copy)']);
  expect(counters()[0].teams.map(team => team.name)).toEqual(['Us', 'Them', 'Team 3']);
});

it("accorde les nombres et les rangs à l'anglaise", () => {
  expect([0, 1, 2].map(t.count.counters)).toEqual(['0 counters', '1 counter', '2 counters']);
  expect(t.count.matches(2)).toBe('2 matches');
  expect([1, 2, 3, 4, 11, 12, 13, 21].map(t.history.rank)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st']);
});

it('raconte une partie terminée', () => {
  const entry: HistoryEntry = {
    date: '2026-12-08T18:00:00.000Z',
    mode: 'tap',
    winners: [{ name: 'Us', color: '#000000' }],
    scores: [
      { name: 'Them', color: '#ffffff', score: 4 },
      { name: 'Us', color: '#000000', score: 7 },
    ],
  };
  expect(verdict(entry, rankScores(entry))).toBe('Winner: Us, by 3 points');
  expect(formatDuration(entry.date, entry.date)).toBe('less than a minute');
});

it('traduit les messages de sauvegarde venus du code partagé', () => {
  const message = (text: string) => {
    const parsed = parseBackup(text);
    return parsed.ok ? null : backupError(parsed.error);
  };
  expect(message('')).toBe(t.backup.errorEmpty);
  expect(message('bonjour')).toBe(t.backup.errorInvalid);
  expect(message('{"counters":[],"version":2}')).toBe(t.backup.errorNewer);
});

it('traduit la description de chaque thème', () => {
  for (const theme of THEMES) expect(themeText(theme).mood).not.toBe(theme.mood);
});

it('traduit les dés', () => {
  expect(summarize([{ kind: 'coin', side: 0 }, { kind: 'yesno', side: 0 }, { kind: 'color', side: 0 }]).parts).toEqual([
    'Tails',
    'YES',
    'Red',
  ]);
});

// Un caractère absent de la mini-police laisserait une face vide, sans erreur.
it('sait dessiner toutes les marques des dés, dans les deux langues', () => {
  const french = [fr.dice.tails.mark, fr.dice.heads.mark, fr.dice.yes, fr.dice.no];
  const english = DIE_KINDS.flatMap(kind => kind.sides.flatMap(side => ('text' in side && side.text ? [side.text] : [])));
  for (const char of new Set([...french, ...english].join(''))) {
    expect([char, layoutText(char).strokes.length > 0]).toEqual([char, true]);
  }
});

it('affiche les écrans en anglais, de la création au point marqué', async () => {
  await renderRouter('src/app', { initialUrl: '/' });
  expect(screen.getByText('No counter yet')).toBeTruthy();

  await fireEvent.press(screen.getByText('Create my first counter'));
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Padel');
  await fireEvent.press(screen.getByText('Create'));
  expect(screen.getByLabelText(/^Us, /)).toBeTruthy();

  const [counter] = counters();
  await act(() => {
    scorePoint(counter.id, counter.teams[0].id);
  });
  expect(screen.getByText('LEADING')).toBeTruthy();
  expect(screen.getByText('+1 for Us')).toBeTruthy();
  expect(screen.getByText('Undo')).toBeTruthy();
  expect(screen.getByText('Reset')).toBeTruthy();
});

it('affiche les réglages et les dés en anglais', async () => {
  await renderRouter('src/app', { initialUrl: '/settings' });
  for (const title of ['Settings', 'Theme', 'Preferences', 'Backup']) expect(screen.getByText(title)).toBeTruthy();
  expect(screen.getByText('Slate')).toBeTruthy();
});

it('propose de lancer les dés en anglais', async () => {
  await renderRouter('src/app', { initialUrl: '/dice' });
  expect(screen.getByText('Roll')).toBeTruthy();
  expect(screen.getByLabelText('Choose dice')).toBeTruthy();
});
