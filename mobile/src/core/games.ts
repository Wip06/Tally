/**
 * Modèles de jeu : des réglages tout prêts à la création d'un compteur, modifiables ensuite.
 * Pas de noms de marque ici : seulement des jeux du domaine public.
 */
import { STEPS } from './options';
import { GAME_MODES, type GameMode } from './rounds';

export const GAME_IDS = ['belote', 'tarot', 'petanque', 'darts', 'tennis', 'rummy', 'tenThousand', 'hearts'] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface GameModel {
  mode: GameMode;
  /** Deux camps (« Nous » et « Eux »), ou chacun pour soi. */
  sides: 'teams' | 'players';
  count: number;
  target: number | null;
  lowestWins?: boolean;
  countdown?: boolean;
  /** Points par toucher, en mode « Clic ». */
  step?: number;
}

export const GAMES: Record<GameId, GameModel> = {
  belote: { mode: 'rounds', sides: 'teams', count: 2, target: 1000 },
  tarot: { mode: 'rounds', sides: 'players', count: 4, target: null },
  petanque: { mode: 'tap', sides: 'teams', count: 2, target: 13 },
  darts: { mode: 'rounds', sides: 'players', count: 2, target: 501, countdown: true },
  tennis: { mode: 'tennis', sides: 'teams', count: 2, target: null },
  rummy: { mode: 'rounds', sides: 'players', count: 4, target: null, lowestWins: true },
  tenThousand: { mode: 'rounds', sides: 'players', count: 4, target: 10000 },
  hearts: { mode: 'rounds', sides: 'players', count: 4, target: 100, lowestWins: true },
};

/** Modèle créé par l'utilisateur. */
export interface CustomGame extends GameModel {
  id: string;
  name: string;
}

/** Modèle choisi à la création ; `null` : sans modèle. */
export type GameChoice = GameId | CustomGame | null;

export const MIN_PLAYERS = 2;
/** Autant que de couleurs d'équipe dans un thème. */
export const MAX_PLAYERS = 12;
export const MAX_GAME_NAME = 30;
const MAX_TARGET = 999_999;
const DEFAULT_COUNTDOWN = 501;

export function modelOf(game: NonNullable<GameChoice>): GameModel {
  return typeof game === 'string' ? GAMES[game] : game;
}

/** Relit un modèle enregistré ou reçu d'une sauvegarde, et retire les réglages qui ne vont pas avec son mode. */
export function readCustomGame(value: unknown): CustomGame | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Partial<Record<keyof CustomGame, unknown>>;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, MAX_GAME_NAME) : '';
  const mode = GAME_MODES.find(m => m === raw.mode);
  if (typeof raw.id !== 'string' || !raw.id || !name || !mode) return null;

  const tennis = mode === 'tennis';
  const countdown = mode === 'rounds' && raw.countdown === true;
  const count = typeof raw.count === 'number' && Number.isFinite(raw.count) ? Math.round(raw.count) : MIN_PLAYERS;
  const target = typeof raw.target === 'number' && raw.target >= 1 ? Math.min(Math.floor(raw.target), MAX_TARGET) : null;
  return {
    id: raw.id,
    name,
    mode,
    sides: raw.sides === 'teams' ? 'teams' : 'players',
    count: tennis ? 2 : Math.min(Math.max(count, MIN_PLAYERS), MAX_PLAYERS),
    // Un décompte a besoin d'un départ.
    target: tennis ? null : (target ?? (countdown ? DEFAULT_COUNTDOWN : null)),
    lowestWins: !tennis && !countdown && raw.lowestWins === true,
    countdown,
    step: mode === 'tap' ? (STEPS.find(step => step === raw.step) ?? 1) : 1,
  };
}
