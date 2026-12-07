/**
 * Compte à rebours unique, hors des écrans : il continue quand on quitte le minuteur.
 * Calé sur l'heure de fin plutôt que sur le nombre de ticks : il reste juste même quand
 * le système suspend l'app en arrière-plan (voir tickCountdown au retour au premier plan).
 */
import { useSyncExternalStore } from 'react';

import { DEFAULT_TIMER_MINUTES, type TimerCounter } from '../core/shared';

export interface CountdownState {
  counterId: string | null;
  /** Durée totale, en secondes. */
  total: number;
  /** Temps restant, en secondes. */
  remaining: number;
  running: boolean;
}

const IDLE: CountdownState = { counterId: null, total: 0, remaining: 0, running: false };
const TICK_MS = 250;

let current: CountdownState = IDLE;
let remainingMs = 0;
let endAt = 0;
let interval: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();
const finishListeners = new Set<(counterId: string) => void>();

function set(patch: Partial<CountdownState>): void {
  current = { ...current, ...patch };
  listeners.forEach(listener => listener());
}

const toSeconds = (ms: number) => Math.ceil(ms / 1000);

function halt(): void {
  clearInterval(interval);
  interval = undefined;
}

/** Arrête et recharge le minuteur avec la durée du compteur. */
export function loadCountdown(counter: TimerCounter): void {
  halt();
  const total = (counter.durationMinutes || DEFAULT_TIMER_MINUTES) * 60;
  remainingMs = total * 1000;
  set({ counterId: counter.id, total, remaining: total, running: false });
}

export function startCountdown(): void {
  if (current.running || remainingMs <= 0) return;
  endAt = Date.now() + remainingMs;
  set({ running: true });
  interval = setInterval(tickCountdown, TICK_MS);
}

export function pauseCountdown(): void {
  if (!current.running) return;
  halt();
  remainingMs = Math.max(0, endAt - Date.now());
  set({ running: false, remaining: toSeconds(remainingMs) });
}

export function toggleCountdown(): void {
  if (current.running) pauseCountdown();
  else startCountdown();
}

/** Recalcule le temps restant. Appelé en continu et au retour au premier plan. */
export function tickCountdown(): void {
  if (!current.running) return;
  remainingMs = Math.max(0, endAt - Date.now());
  const remaining = toSeconds(remainingMs);
  if (remaining > 0) {
    if (remaining !== current.remaining) set({ remaining });
    return;
  }
  halt();
  set({ running: false, remaining: 0 });
  const { counterId } = current;
  if (counterId) finishListeners.forEach(listener => listener(counterId));
}

/** Oublie le minuteur en cours ; avec un identifiant, seulement s'il s'agit de celui-là. */
export function releaseCountdown(counterId?: string): void {
  if (counterId !== undefined && current.counterId !== counterId) return;
  halt();
  remainingMs = 0;
  set(IDLE);
}

export function getCountdown(): CountdownState {
  return current;
}

export function onCountdownFinish(listener: (counterId: string) => void): () => void {
  finishListeners.add(listener);
  return () => {
    finishListeners.delete(listener);
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCountdown(): CountdownState {
  return useSyncExternalStore(subscribe, getCountdown);
}
