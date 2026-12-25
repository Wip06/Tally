/** Modèles fournis que l'utilisateur ne veut plus voir à la création. Enregistrés sur l'appareil, hors des sauvegardes. */
import { useSyncExternalStore } from 'react';

import { GAME_IDS, type GameId } from '../core/games';
// Installe localStorage avant la première lecture.
import '../core/shared';

const STORAGE_KEY = 'tally-mobile-hidden-games-v1';

function load(): GameId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? GAME_IDS.filter(id => stored.includes(id)) : [];
  } catch (e) {
    console.warn('Modèles masqués illisibles.', e);
    return [];
  }
}

let current: readonly GameId[] = load();
const listeners = new Set<() => void>();

export function getHiddenGames(): readonly GameId[] {
  return current;
}

export function setGameHidden(id: GameId, hidden: boolean): void {
  current = GAME_IDS.filter(game => (game === id ? hidden : current.includes(game)));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useHiddenGames(): readonly GameId[] {
  return useSyncExternalStore(subscribe, getHiddenGames);
}
