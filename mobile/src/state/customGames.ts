/** Modèles de jeu créés par l'utilisateur. Enregistrés sur l'appareil, et joints aux sauvegardes. */
import { useSyncExternalStore } from 'react';

import { readCustomGame, type CustomGame } from '../core/games';
import { createBackup, uid, type Counter, type ThemeId } from '../core/shared';

const STORAGE_KEY = 'tally-mobile-games-v1';

function readList(value: unknown): CustomGame[] {
  if (!Array.isArray(value)) return [];
  const games = new Map<string, CustomGame>();
  for (const item of value) {
    const game = readCustomGame(item);
    if (game) games.set(game.id, game);
  }
  return [...games.values()];
}

function load(): CustomGame[] {
  try {
    return readList(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch (e) {
    console.warn('Modèles de jeu illisibles.', e);
    return [];
  }
}

let current: readonly CustomGame[] = load();
const listeners = new Set<() => void>();

function store(games: readonly CustomGame[]): void {
  current = games;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
  listeners.forEach(listener => listener());
}

/** Ajoute les modèles donnés ; ceux qui portent un identifiant connu remplacent l'ancien, à sa place. */
function merge(games: readonly CustomGame[]): void {
  const byId = new Map(current.map(game => [game.id, game]));
  for (const game of games) byId.set(game.id, game);
  store([...byId.values()]);
}

export function getCustomGames(): readonly CustomGame[] {
  return current;
}

/** Crée un modèle, ou modifie celui qui porte `id`. Renvoie `null` sans nom. */
export function saveCustomGame(game: Omit<CustomGame, 'id'> & { id?: string }): CustomGame | null {
  const saved = readCustomGame({ ...game, id: game.id ?? uid('g') });
  if (saved) merge([saved]);
  return saved;
}

/** Les compteurs déjà créés avec ce modèle ne changent pas. */
export function deleteCustomGame(id: string): void {
  store(current.filter(game => game.id !== id));
}

// ---------- Sauvegarde ----------

/** Sauvegarde du code partagé, avec les modèles en plus. Une version sans modèles ignore ce champ. */
export function createFullBackup(counters: readonly Counter[], theme: ThemeId): string {
  const backup = JSON.parse(createBackup(counters, theme)) as object;
  return JSON.stringify(current.length ? { ...backup, games: current } : backup);
}

/** Ajoute les modèles d'une sauvegarde déjà vérifiée, sans retirer ceux de l'appareil. */
export function restoreCustomGames(text: string): void {
  const games = readList((JSON.parse(text) as { games?: unknown }).games);
  if (games.length) merge(games);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCustomGames(): readonly CustomGame[] {
  return useSyncExternalStore(subscribe, getCustomGames);
}
