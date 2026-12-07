/**
 * Options de partie propres à l'application. Elles sont rangées sur les compteurs et les parties :
 * le site les conserve (sauvegarde comprise) mais ne les interprète pas.
 */
import { hasReachedTarget, targetScoreOf, type Counter, type HistoryEntry, type Team } from './shared';

export interface GameOptions {
  /** Points ajoutés ou retirés par toucher (mode « Clic »). */
  step?: number;
  /** Le plus petit score gagne ; l'objectif devient alors la limite qui termine la partie. */
  lowestWins?: boolean;
}

export const STEPS = [1, 2, 5, 10] as const;

export function stepOf(counter: Counter): number {
  const { step } = counter as Counter & GameOptions;
  return counter.mode === 'tap' && (STEPS as readonly number[]).includes(step ?? 1) ? (step ?? 1) : 1;
}

export function lowestWins(counter: Counter): boolean {
  // Le tennis a ses propres règles.
  return counter.mode !== 'tennis' && (counter as Counter & GameOptions).lowestWins === true;
}

export function isLowestWinsEntry(entry: HistoryEntry): boolean {
  return (entry as HistoryEntry & GameOptions).lowestWins === true;
}

export function isWinner(counter: Counter, team: Team): boolean {
  if (!lowestWins(counter)) return hasReachedTarget(counter, team);
  const limit = targetScoreOf(counter);
  if (limit === null || !counter.teams.some(t => t.score >= limit)) return false;
  return team.score === Math.min(...counter.teams.map(t => t.score));
}

/** Annonce quand `team` vient d'atteindre l'objectif (ou la limite). */
export function targetMessage(counter: Counter, team: Team): string {
  if (!lowestWins(counter)) return `${team.name} atteint l'objectif !`;
  const winners = counter.teams.filter(t => isWinner(counter, t)).map(t => t.name);
  return `${team.name} atteint la limite : ${winners.join(' et ')} ${winners.length > 1 ? 'gagnent' : 'gagne'} !`;
}

/** Corrige une partie archivée par la logique du site, qui désigne toujours le plus grand score. */
export function applyLowestWins(entry: HistoryEntry): void {
  const min = Math.min(...entry.scores.map(s => s.score));
  entry.winners = entry.scores.filter(s => s.score === min).map(({ name, color }) => ({ name, color }));
  (entry as HistoryEntry & GameOptions).lowestWins = true;
}
