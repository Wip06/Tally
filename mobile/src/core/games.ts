/**
 * Modèles de jeu : des réglages tout prêts à la création d'un compteur, modifiables ensuite.
 * Pas de noms de marque ici : seulement des jeux du domaine public.
 */
import type { GameMode } from './rounds';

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
