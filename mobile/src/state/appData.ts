/**
 * Données de l'app côté React. Les règles et la persistance sont celles du site (../src/store.ts),
 * qui modifie ses objets sur place ; après chaque action on publie une copie, que React compare.
 */
import { useSyncExternalStore } from 'react';

import {
  addTeam as addTeamData,
  commitScoreChange,
  createCounter,
  createTimer,
  currentTheme,
  DEFAULT_THEME_ID,
  deleteCounter,
  findLeader,
  getCounter,
  getTheme,
  logMatchToHistory,
  removeTeam as removeTeamData,
  replaceAllCounters,
  resetScores,
  saveState,
  scoreTennisPoint,
  setCurrentTheme,
  state,
  targetScoreOf,
  type Counter,
  type CounterType,
  type ScoreCounter,
  type Team,
  type ThemeId,
  uid,
} from '../core/shared';
import { isAvailableTheme } from '../core/availableThemes';
import { applyLowestWins, lowestWins, stepOf, type GameOptions } from '../core/options';
import { MATERIALS } from '../core/materials';
import { modelOf, type GameChoice } from '../core/games';
import { absorbScores, archiveRounds, gameModeOf, roundsOf, writeRounds, type GameMode, type Round, type RoundOptions } from '../core/rounds';
import { t } from '../i18n';
import { loadCountdown, getCountdown, releaseCountdown } from './countdown';
import { getMaterialId, subscribeMaterial } from './material';
import { getPremium, subscribePremium } from './premium';
import { dismissUndo, pushUndo, takeUndo } from './undo';

export interface AppData {
  counters: Counter[];
  themeId: ThemeId;
  /** Équipe en tête, par compteur. */
  leaders: Record<string, string>;
}

/** En cas d'égalité, l'équipe déjà en tête garde sa place. Volontairement non sauvegardé. */
const leaderMemory = new Map<string, string>();

function takeSnapshot(): AppData {
  const leaders: Record<string, string> = {};
  for (const counter of state.counters) {
    // Quand le plus petit score gagne, on classe les scores inversés avec la même règle.
    const teams = lowestWins(counter) ? counter.teams.map(t => ({ ...t, score: -t.score })) : counter.teams;
    const leader = findLeader(teams, counter.mode, leaderMemory.get(counter.id) ?? null);
    if (leader) {
      leaderMemory.set(counter.id, leader.id);
      leaders[counter.id] = leader.id;
    } else {
      leaderMemory.delete(counter.id);
    }
  }
  const counters = JSON.parse(JSON.stringify(state.counters)) as Counter[];
  // Une matière à l'essai habille la copie affichée ; les données gardent les couleurs du thème.
  const material = getMaterialId();
  if (material) remapColors(counters, currentTheme().teamColors, MATERIALS[material].teamColors);
  return {
    counters,
    themeId: currentTheme().id,
    leaders,
  };
}

let snapshot = takeSnapshot();
subscribeMaterial(publish);
const listeners = new Set<() => void>();

/** Un thème premium ne s'applique qu'une fois le premium acheté. */
function canUseTheme(id: ThemeId): boolean {
  return isAvailableTheme(id, getPremium().owned);
}

// Un thème gardé pour le premium, choisi dans une version d'essai, revient au thème par défaut.
if (!canUseTheme(currentTheme().id)) setTheme(DEFAULT_THEME_ID);
// Un achat remboursé ou annulé referme aussi le thème premium qui était appliqué.
subscribePremium(() => {
  if (!canUseTheme(currentTheme().id)) setTheme(DEFAULT_THEME_ID);
});

function publish(): void {
  snapshot = takeSnapshot();
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAppData(): AppData {
  return snapshot;
}

export function useAppData(): AppData {
  return useSyncExternalStore(subscribe, getAppData);
}

// ---------- Compteurs ----------

export function gameName(game: NonNullable<GameChoice>): string {
  return typeof game === 'string' ? t.games.names[game] : game.name;
}

/** `game` : modèle dont le compteur de score reprend les réglages. */
export function createItem(type: CounterType, name: string, minutes: string, game: GameChoice = null): string {
  // Le code partagé nomme en français : on donne les noms par défaut dans la langue de l'app.
  if (type === 'timer') {
    const timer = createTimer(name.trim() || t.common.timer, parseInt(minutes.trim(), 10));
    publish();
    return timer.id;
  }
  const counter = createCounter(name.trim() || (game ? gameName(game) : t.defaults.counter));
  const [us, them] = counter.teams;
  us.name = t.defaults.us;
  them.name = t.defaults.them;
  if (game) applyGame(counter, game);
  saveState();
  publish();
  return counter.id;
}

/** Règle un compteur tout neuf (sans sauvegarder). */
function applyGame(counter: ScoreCounter, game: NonNullable<GameChoice>): void {
  const { mode, sides, count, target, lowestWins: lowest = false, countdown = false, step = 1 } = modelOf(game);
  while (counter.teams.length < count) {
    addTeamData(counter);
    counter.teams[counter.teams.length - 1].name = t.defaults.team(counter.teams.length);
  }
  if (sides === 'players') counter.teams.forEach((team, i) => (team.name = t.defaults.player(i + 1)));
  const options = counter as ScoreCounter & GameOptions & RoundOptions;
  options.mode = mode === 'rounds' ? 'manual' : mode;
  options.sheet = mode === 'rounds';
  options.targetScore = target;
  options.lowestWins = lowest;
  options.countdown = countdown;
  options.step = step;
}

export function removeCounter(counterId: string): void {
  releaseCountdown(counterId);
  dismissUndo();
  leaderMemory.delete(counterId);
  deleteCounter(counterId);
  publish();
}

function update(counterId: string, change: (counter: Counter) => void): void {
  const counter = getCounter(counterId);
  if (!counter) return;
  change(counter);
  publish();
}

export function renameCounter(counterId: string, name: string): void {
  update(counterId, counter => {
    counter.name = name;
    saveState();
  });
}

export function setScoreMode(counterId: string, mode: GameMode): void {
  update(counterId, counter => {
    const sheet = mode === 'rounds';
    counter.mode = sheet ? 'manual' : mode;
    (counter as Counter & RoundOptions).sheet = sheet;
    if (sheet) absorbScores(counter);
    dismissUndo();
    saveState();
  });
}

export function setTargetScore(counterId: string, raw: string): void {
  update(counterId, counter => {
    if (counter.type !== 'score') return;
    const value = parseInt(raw.trim(), 10);
    counter.targetScore = Number.isNaN(value) || value <= 0 ? null : value;
    // En décompte, l'objectif est le départ : les manches qui dépassent zéro changent avec lui.
    if (gameModeOf(counter) === 'rounds') writeRounds(counter, roundsOf(counter));
    saveState();
  });
}

export function setTimerDuration(counterId: string, raw: string): void {
  update(counterId, counter => {
    if (counter.type !== 'timer') return;
    const value = parseInt(raw.trim(), 10);
    if (Number.isNaN(value) || value <= 0 || value === counter.durationMinutes) return;
    counter.durationMinutes = value;
    saveState();
    if (getCountdown().counterId === counter.id) loadCountdown(counter);
  });
}

export function setStep(counterId: string, step: number): void {
  update(counterId, counter => {
    (counter as Counter & GameOptions).step = step;
    saveState();
  });
}

export function setLowestWins(counterId: string, value: boolean): void {
  update(counterId, counter => {
    (counter as Counter & GameOptions).lowestWins = value;
    leaderMemory.delete(counter.id);
    saveState();
  });
}

export function setCountdown(counterId: string, value: boolean): void {
  update(counterId, counter => {
    (counter as Counter & RoundOptions).countdown = value;
    leaderMemory.delete(counter.id);
    if (gameModeOf(counter) === 'rounds') writeRounds(counter, roundsOf(counter));
    saveState();
  });
}

/** Copie un compteur avec ses réglages et ses équipes, prêt pour une nouvelle partie sans historique. */
export function duplicateCounter(counterId: string): string | null {
  const source = getCounter(counterId);
  if (!source) return null;
  const copy = JSON.parse(JSON.stringify(source)) as Counter;
  copy.id = uid('c');
  copy.name = t.defaults.copyOf(source.name);
  copy.teams = copy.teams.map(team => ({ ...team, id: uid('t') }));
  copy.history = undefined;
  copy.servingTeamId = null;
  resetScores(copy);
  writeRounds(copy, []);
  state.counters.push(copy);
  saveState();
  publish();
  return copy.id;
}

// ---------- Équipes ----------

function updateTeam(counterId: string, teamId: string, change: (counter: Counter, team: Team) => void): void {
  update(counterId, counter => {
    const team = counter.teams.find(t => t.id === teamId);
    if (team) change(counter, team);
  });
}

export function addTeam(counterId: string): void {
  update(counterId, counter => {
    dismissUndo();
    addTeamData(counter);
    counter.teams[counter.teams.length - 1].name = t.defaults.team(counter.teams.length);
    saveState();
  });
}

export function removeTeam(counterId: string, teamId: string): void {
  update(counterId, counter => {
    dismissUndo();
    removeTeamData(counter, teamId);
  });
}

export function renameTeam(counterId: string, teamId: string, name: string): void {
  updateTeam(counterId, teamId, (_, team) => {
    team.name = name;
    saveState();
  });
}

export function setTeamColor(counterId: string, teamId: string, color: string): void {
  updateTeam(counterId, teamId, (_, team) => {
    team.color = color;
    saveState();
  });
}

/** Donne le service à une équipe (tirage au sort en tennis). */
export function setServing(counterId: string, teamId: string): void {
  updateTeam(counterId, teamId, counter => {
    counter.servingTeamId = teamId;
    saveState();
  });
}

export function toggleServing(counterId: string, teamId: string): void {
  updateTeam(counterId, teamId, counter => {
    counter.servingTeamId = counter.servingTeamId === teamId ? null : teamId;
    saveState();
  });
}

// ---------- Scores ----------

function crossedTarget(counter: Counter, team: Team, previousScore: number): boolean {
  const target = targetScoreOf(counter);
  return target !== null && team.score >= target && previousScore < target;
}

/** Marque un point (modes « Clic +1 » et tennis). Renvoie vrai si l'équipe vient d'atteindre l'objectif. */
export function scorePoint(counterId: string, teamId: string): boolean {
  let reached = false;
  updateTeam(counterId, teamId, (counter, team) => {
    if (counter.mode === 'manual') return;
    const previous = team.score;
    if (counter.mode === 'tennis') {
      pushUndo(counter, t.undo.point(team.name));
      scoreTennisPoint(counter, team);
    } else {
      const step = stepOf(counter);
      pushUndo(counter, t.undo.added(step, team.name));
      team.score += step;
    }
    commitScoreChange(counter);
    reached = crossedTarget(counter, team, previous);
  });
  return reached;
}

export function removePoint(counterId: string, teamId: string): void {
  updateTeam(counterId, teamId, (counter, team) => {
    if (counter.mode === 'manual') return;
    if (counter.mode === 'tennis') {
      if (team.points === 0) return;
      pushUndo(counter, t.undo.removedPoint(team.name));
      team.points -= 1;
    } else {
      const step = stepOf(counter);
      pushUndo(counter, t.undo.removed(step, team.name));
      team.score -= step;
    }
    commitScoreChange(counter);
  });
}

/** Fixe le score (mode « Libre »). Renvoie vrai si l'équipe vient d'atteindre l'objectif. */
export function setScore(counterId: string, teamId: string, score: number): boolean {
  let reached = false;
  updateTeam(counterId, teamId, (counter, team) => {
    const previous = team.score;
    if (score === previous) return;
    pushUndo(counter, t.undo.edited(team.name));
    team.score = score;
    commitScoreChange(counter);
    reached = crossedTarget(counter, team, previous);
  });
  return reached;
}

/**
 * Ajoute une manche (`index` nul), en corrige une, ou la supprime (`round` nul).
 * Renvoie l'équipe à annoncer si l'objectif vient d'être atteint : la mieux placée de celles qui le passent.
 */
export function saveRound(counterId: string, index: number | null, round: Round | null): string | null {
  let reached: string | null = null;
  update(counterId, counter => {
    if (gameModeOf(counter) !== 'rounds') return;
    const rounds = roundsOf(counter);
    if (index !== null && !rounds[index]) return;
    const before = new Map(counter.teams.map(team => [team.id, team.score]));
    const number = (index ?? rounds.length) + 1;
    if (round) pushUndo(counter, index === null ? t.undo.roundAdded(number) : t.undo.roundEdited(number));
    else pushUndo(counter, t.undo.roundDeleted(number));
    if (round) rounds.splice(index ?? rounds.length, 1, round);
    else if (index !== null) rounds.splice(index, 1);
    writeRounds(counter, rounds);
    commitScoreChange(counter);
    const crossed = counter.teams.filter(team => crossedTarget(counter, team, before.get(team.id) ?? 0));
    reached = crossed.sort((a, b) => b.score - a.score)[0]?.id ?? null;
  });
  return reached;
}

/**
 * Remet les scores à zéro. Pour un compteur de score, la partie rejoint l'historique.
 * Renvoie vrai si une partie a été ajoutée à l'historique.
 */
export function resetMatch(counterId: string): boolean {
  let saved = false;
  update(counterId, counter => {
    // L'instantané est pris avant l'ajout à l'historique : « Annuler » retire aussi la partie enregistrée.
    pushUndo(counter, t.undo.reset);
    if (counter.type === 'score') {
      const previous = counter.history?.[0];
      logMatchToHistory(counter);
      const logged = counter.history?.[0];
      saved = !!logged && logged !== previous;
      if (logged && saved && lowestWins(counter)) applyLowestWins(logged);
      if (logged && saved && gameModeOf(counter) === 'rounds') archiveRounds(counter, logged);
      counter.servingTeamId = null;
    }
    resetScores(counter);
    writeRounds(counter, []);
    leaderMemory.delete(counter.id);
    saveState();
  });
  return saved;
}

export function undoLastAction(): void {
  const entry = takeUndo();
  if (!entry) return;
  update(entry.counterId, counter => {
    counter.teams = entry.teams;
    counter.history = entry.history;
    counter.matchStartedAt = entry.matchStartedAt;
    counter.servingTeamId = entry.servingTeamId;
    (counter as Counter & RoundOptions).rounds = entry.rounds;
    saveState();
  });
}

// ---------- Thème et sauvegarde ----------

/**
 * Les équipes (et l'historique) qui portent une couleur du thème précédent prennent la couleur
 * à la même place dans le nouveau thème. Les couleurs personnalisées ne bougent pas.
 */
function remapColors(counters: readonly Counter[], from: readonly string[], to: readonly string[]): void {
  const remap = (item: { color: string }) => {
    const index = from.findIndex(c => c.toLowerCase() === item.color.toLowerCase());
    if (index >= 0 && to[index]) item.color = to[index];
  };
  for (const counter of counters) {
    counter.teams.forEach(remap);
    for (const entry of counter.history ?? []) {
      entry.scores.forEach(remap);
      entry.winners.forEach(remap);
    }
  }
}

export function setTheme(id: ThemeId): void {
  const previous = currentTheme();
  if (previous.id === id) return;
  // L'instantané d'annulation porte les anciennes couleurs.
  dismissUndo();
  setCurrentTheme(id);
  remapColors(state.counters, previous.teamColors, getTheme(id).teamColors);
  saveState();
  publish();
}

/** Remplace toutes les données par celles d'une sauvegarde. Renvoie le nombre de compteurs. */
export function restoreBackup(counters: readonly unknown[], theme: ThemeId | null): number {
  releaseCountdown();
  dismissUndo();
  leaderMemory.clear();
  const count = replaceAllCounters(counters);
  // Le thème d'une sauvegarde du site peut être réservé au premium : on garde alors le thème actuel.
  if (theme && canUseTheme(theme)) setCurrentTheme(theme);
  publish();
  return count;
}
