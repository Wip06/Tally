/**
 * Feuille de manches : le score de chaque équipe est la somme de ses manches.
 * C'est une option d'un compteur « Libre » : le site, qui ne la connaît pas, garde les manches
 * dans ses sauvegardes et affiche les totaux.
 */
import { SCORE_MODES, type Counter, type HistoryEntry, type ScoreMode } from './shared';

/** Points d'une manche par équipe. Une équipe absente (arrivée plus tard) n'a pas joué la manche. */
export type Round = Record<string, number>;

export interface RoundOptions {
  sheet?: boolean;
  rounds?: Round[];
}

/** Modes proposés par l'app : ceux du site, plus la feuille de manches. */
export type GameMode = ScoreMode | 'rounds';
export const GAME_MODES: readonly GameMode[] = SCORE_MODES.flatMap(mode => (mode === 'manual' ? [mode, 'rounds' as const] : [mode]));

export function gameModeOf(counter: Counter): GameMode {
  const { sheet } = counter as Counter & RoundOptions;
  return counter.type === 'score' && counter.mode === 'manual' && sheet === true ? 'rounds' : counter.mode;
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Les manches viennent parfois d'une sauvegarde collée à la main : on ne garde que des nombres. */
export function roundsOf(counter: Counter): Round[] {
  const { rounds } = counter as Counter & RoundOptions;
  if (!Array.isArray(rounds)) return [];
  return rounds.map(round => Object.fromEntries(Object.entries(round ?? {}).filter(([, value]) => isNumber(value))));
}

export function roundTotal(rounds: readonly Round[], teamId: string): number {
  return rounds.reduce((sum, round) => sum + (round[teamId] ?? 0), 0);
}

/** Enregistre les manches et recalcule les scores (sans sauvegarder). */
export function writeRounds(counter: Counter, rounds: Round[]): void {
  (counter as Counter & RoundOptions).rounds = rounds;
  for (const team of counter.teams) team.score = roundTotal(rounds, team.id);
}

/** Des points marqués dans un autre mode deviennent une manche : passer à la feuille ne perd rien. */
export function absorbScores(counter: Counter): void {
  const rounds = roundsOf(counter);
  const gaps = counter.teams.map(team => [team.id, team.score - roundTotal(rounds, team.id)] as const);
  if (gaps.some(([, gap]) => gap !== 0)) rounds.push(Object.fromEntries(gaps));
  writeRounds(counter, rounds);
}

// ---------- Parties terminées ----------

type EntryWithRounds = HistoryEntry & { rounds?: (number | null)[][] };

/** Joint les manches à la partie archivée, dans l'ordre de ses équipes. */
export function archiveRounds(counter: Counter, entry: HistoryEntry): void {
  (entry as EntryWithRounds).rounds = roundsOf(counter).map(round => counter.teams.map(team => round[team.id] ?? null));
}

export function entryRounds(entry: HistoryEntry): (number | null)[][] {
  const { rounds } = entry as EntryWithRounds;
  if (!Array.isArray(rounds)) return [];
  return rounds.filter(Array.isArray).map(round => entry.scores.map((_, i) => (isNumber(round[i]) ? round[i] : null)));
}
