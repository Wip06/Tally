/** Résultat d'une partie, tel qu'il est dessiné sur l'image à partager. */
import { rankScores, type RankedScore } from './history';
import { applyLowestWins, lowestWins } from './options';
import { archiveRounds, entryRounds, gameModeOf } from './rounds';
import { logMatchToHistory, type Counter, type HistoryEntry } from './shared';

/** Au-delà, les lignes du tableau deviendraient illisibles sur l'image. */
export const MAX_IMAGE_ROUNDS = 20;
export const MAX_IMAGE_COLUMNS = 8;

/** La partie en cours, comme elle serait archivée. Rien n'est enregistré ; `null` tant que personne n'a marqué. */
export function currentResult(counter: Counter): HistoryEntry | null {
  if (counter.type !== 'score') return null;
  const copy = JSON.parse(JSON.stringify(counter)) as Counter;
  copy.history = [];
  logMatchToHistory(copy);
  const entry = copy.history[0];
  if (!entry) return null;
  if (lowestWins(copy)) applyLowestWins(entry);
  if (gameModeOf(copy) === 'rounds') archiveRounds(copy, entry);
  return entry;
}

export function roundsFitImage(entry: HistoryEntry): boolean {
  return entryRounds(entry).length <= MAX_IMAGE_ROUNDS && entry.scores.length <= MAX_IMAGE_COLUMNS;
}

export interface ResultBand extends RankedScore {
  /** Part de la hauteur disponible, de 0 à 1. */
  share: number;
}

/** Une bande par joueur, du premier au dernier : les vainqueurs ont la plus haute, puis elles diminuent un peu. */
export function resultBands(entry: HistoryEntry): ResultBand[] {
  const ranked = rankScores(entry);
  const weights = ranked.map((score, i) => {
    if (score.rank === 1) return ranked.length === 2 ? 1.6 : 2;
    return ranked.length === 2 ? 1 : 1.15 - (0.3 * i) / ranked.length;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return ranked.map((score, i) => ({ ...score, share: weights[i] / total }));
}
