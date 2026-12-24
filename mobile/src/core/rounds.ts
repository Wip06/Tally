/**
 * Feuille de manches : le score de chaque équipe est la somme de ses manches.
 * C'est une option d'un compteur « Libre » : le site, qui ne la connaît pas, garde les manches
 * dans ses sauvegardes et affiche les totaux.
 */
import { SCORE_MODES, targetScoreOf, type Counter, type HistoryEntry, type ScoreMode } from './shared';

/** Points d'une manche par équipe. Une équipe absente (arrivée plus tard) n'a pas joué la manche. */
export type Round = Record<string, number>;

export interface RoundOptions {
  sheet?: boolean;
  rounds?: Round[];
  /** Décompte : on part de l'objectif et le premier à zéro pile gagne (fléchettes). */
  countdown?: boolean;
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

/**
 * Score de départ du décompte, ou `null` sans décompte. Le score enregistré reste le total des points
 * marqués, qui monte : classement, objectif et historique gardent les règles habituelles.
 * Seul l'affichage est inversé, par `shownScore`.
 */
export function countdownStart(counter: Counter): number | null {
  const { countdown } = counter as Counter & RoundOptions;
  return countdown === true && gameModeOf(counter) === 'rounds' ? targetScoreOf(counter) : null;
}

export function shownScore(score: number, start: number | null): number {
  return start === null ? score : start - score;
}

/** Additionne les manches d'une équipe. En décompte, une manche qui passerait sous zéro ne compte pas. */
export function tally(values: readonly (number | null | undefined)[], start: number | null): { total: number; busts: boolean[] } {
  let total = 0;
  const busts = values.map(value => {
    const bust = start !== null && total + (value ?? 0) > start;
    if (!bust) total += value ?? 0;
    return bust;
  });
  return { total, busts };
}

export function roundTotal(rounds: readonly Round[], teamId: string, start: number | null): number {
  return tally(
    rounds.map(round => round[teamId]),
    start,
  ).total;
}

/** Enregistre les manches et recalcule les scores (sans sauvegarder). */
export function writeRounds(counter: Counter, rounds: Round[]): void {
  (counter as Counter & RoundOptions).rounds = rounds;
  const start = countdownStart(counter);
  for (const team of counter.teams) team.score = roundTotal(rounds, team.id, start);
}

/** Des points marqués dans un autre mode deviennent une manche : passer à la feuille ne perd rien. */
export function absorbScores(counter: Counter): void {
  const rounds = roundsOf(counter);
  const start = countdownStart(counter);
  const gaps = counter.teams.map(team => [team.id, team.score - roundTotal(rounds, team.id, start)] as const);
  if (gaps.some(([, gap]) => gap !== 0)) rounds.push(Object.fromEntries(gaps));
  writeRounds(counter, rounds);
}

// ---------- Parties terminées ----------

type EntryWithRounds = HistoryEntry & { rounds?: (number | null)[][]; countdown?: boolean };

/** Joint les manches à la partie archivée, dans l'ordre de ses équipes. */
export function archiveRounds(counter: Counter, entry: HistoryEntry): void {
  (entry as EntryWithRounds).rounds = roundsOf(counter).map(round => counter.teams.map(team => round[team.id] ?? null));
  if (countdownStart(counter) !== null) (entry as EntryWithRounds).countdown = true;
}

export function entryStart(entry: HistoryEntry): number | null {
  return (entry as EntryWithRounds).countdown === true && isNumber(entry.targetScore) ? entry.targetScore : null;
}

export function entryRounds(entry: HistoryEntry): (number | null)[][] {
  const { rounds } = entry as EntryWithRounds;
  if (!Array.isArray(rounds)) return [];
  return rounds.filter(Array.isArray).map(round => entry.scores.map((_, i) => (isNumber(round[i]) ? round[i] : null)));
}
