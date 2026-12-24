import * as StoreReview from 'expo-store-review';

import { addTeam, createItem, getAppData, resetMatch, scorePoint } from '../src/state/appData';
import { askForReviewIfDue, countFinishedMatch } from '../src/state/review';

jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  requestReview: jest.fn(() => Promise.resolve()),
}));

const request = StoreReview.requestReview as jest.Mock;
const available = StoreReview.isAvailableAsync as jest.Mock;

beforeEach(() => {
  localStorage.removeItem('tally-mobile-review-v1');
  request.mockClear();
});

test("l'avis est demandé à partir de la 3e partie, une seule fois par version", async () => {
  countFinishedMatch();
  countFinishedMatch();
  await askForReviewIfDue();
  expect(request).not.toHaveBeenCalled();
  countFinishedMatch();
  await askForReviewIfDue();
  await askForReviewIfDue();
  expect(request).toHaveBeenCalledTimes(1);
});

test('une fenêtre indisponible ne consomme pas la demande', async () => {
  for (let i = 0; i < 3; i++) countFinishedMatch();
  available.mockResolvedValueOnce(false);
  await askForReviewIfDue();
  expect(request).not.toHaveBeenCalled();
  await askForReviewIfDue();
  expect(request).toHaveBeenCalledTimes(1);
});

test("resetMatch signale seulement les parties ajoutées à l'historique", () => {
  const id = createItem('score', 'Belote', '');
  const counter = () => getAppData().counters.find(c => c.id === id)!;
  while (counter().teams.length < 2) addTeam(id);
  expect(resetMatch(id)).toBe(false);
  scorePoint(id, counter().teams[0].id);
  expect(resetMatch(id)).toBe(true);
  expect(counter().history).toHaveLength(1);
});
