import { useSyncExternalStore } from 'react';

import { roundsOf, type Round } from '../core/rounds';
import { UNDO_TIMEOUT_MS, type Counter, type HistoryEntry, type Team } from '../core/shared';

export interface UndoEntry {
  counterId: string;
  message: string;
  teams: Team[];
  history: HistoryEntry[];
  matchStartedAt: string | null;
  servingTeamId: string | null;
  rounds: Round[];
}

let entry: UndoEntry | null = null;
let timeout: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: UndoEntry | null): void {
  entry = next;
  listeners.forEach(listener => listener());
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Mémorise l'état d'un compteur avant une action ; l'alerte « Annuler » s'affiche quelques secondes. */
export function pushUndo(counter: Counter, message: string): void {
  clearTimeout(timeout);
  set({
    counterId: counter.id,
    message,
    teams: clone(counter.teams),
    history: clone(counter.history ?? []),
    matchStartedAt: counter.matchStartedAt ?? null,
    servingTeamId: counter.servingTeamId ?? null,
    rounds: roundsOf(counter),
  });
  timeout = setTimeout(dismissUndo, UNDO_TIMEOUT_MS);
}

export function dismissUndo(): void {
  clearTimeout(timeout);
  if (entry) set(null);
}

/** Retire et renvoie l'action annulable. */
export function takeUndo(): UndoEntry | null {
  const taken = entry;
  dismissUndo();
  return taken;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUndo(): UndoEntry | null {
  return useSyncExternalStore(subscribe, () => entry);
}
