/** Les dés posés sur la table. La composition est mémorisée sur l'appareil, pas les résultats. */
import { useSyncExternalStore } from 'react';

import { getDieKind, isDieKindId, summarize, type DieKindId } from '../core/dice/kinds';
// Installe localStorage avant la première lecture.
import '../core/shared';

export const MAX_DICE = 8;
export const ROLL_MS = 1300;
const HISTORY_SIZE = 6;
const STORAGE_KEY = 'tally-mobile-dice-v1';

export interface TableDie {
  key: string;
  kind: DieKindId;
  /** Indice de la face sortie. */
  side: number;
  /** Dé gardé : il n'est pas relancé. */
  held: boolean;
  /** Augmente à chaque lancer de ce dé : déclenche son animation. */
  roll: number;
  /** Façon dont il s'est posé : décalage dans sa case (de -1 à 1) et angle sur la table. */
  pose: { x: number; y: number; yaw: number };
}

export interface DiceState {
  dice: TableDie[];
  rolling: boolean;
  /** Le téléphone est agité : les dés roulent sans se poser. */
  shaking: boolean;
  /** Totaux des lancers précédents, le plus récent en premier. */
  history: string[];
}

let sequence = 0;
function newDie(kind: DieKindId): TableDie {
  sequence += 1;
  // Pas tout à fait alignés, même avant le premier lancer.
  return { key: `die-${sequence}`, kind, side: 0, held: false, roll: 0, pose: { x: 0, y: 0, yaw: ((sequence % 5) - 2) * 0.14 } };
}

const spread = () => Math.random() * 2 - 1;

function loadKinds(): DieKindId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (Array.isArray(stored)) return stored.filter(isDieKindId).slice(0, MAX_DICE);
  } catch (e) {
    console.warn('Dés enregistrés illisibles.', e);
  }
  return ['d6', 'd6'];
}

let state: DiceState = { dice: loadKinds().map(newDie), rolling: false, shaking: false, history: [] };
let timeout: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(patch: Partial<DiceState>): void {
  state = { ...state, ...patch };
  if (patch.dice) localStorage.setItem(STORAGE_KEY, JSON.stringify(state.dice.map(die => die.kind)));
  listeners.forEach(listener => listener());
}

export function getDice(): DiceState {
  return state;
}

export function addDie(kind: DieKindId): void {
  if (state.rolling || state.dice.length >= MAX_DICE) return;
  set({ dice: [...state.dice, newDie(kind)] });
}

export function removeDie(key: string): void {
  if (state.rolling) return;
  set({ dice: state.dice.filter(die => die.key !== key) });
}

export function clearDice(): void {
  clearTimeout(timeout);
  set({ dice: [], rolling: false, shaking: false, history: [] });
}

export function toggleHold(key: string): void {
  if (state.rolling) return;
  set({ dice: state.dice.map(die => (die.key === key ? { ...die, held: !die.held } : die)) });
}

const hasFreeDie = () => state.dice.some(die => !die.held);

/** Tire les faces des dés libres et les laisse se poser. */
function land(random: () => number): void {
  clearTimeout(timeout);
  set({
    rolling: true,
    shaking: false,
    dice: state.dice.map(die =>
      die.held
        ? die
        : {
            ...die,
            side: Math.floor(random() * getDieKind(die.kind).sides.length),
            roll: die.roll + 1,
            pose: { x: spread(), y: spread(), yaw: spread() * 0.6 },
          },
    ),
  });
  timeout = setTimeout(() => {
    const { total, parts } = summarize(state.dice);
    set({ rolling: false, history: [total === null ? parts.join(' ') : String(total), ...state.history].slice(0, HISTORY_SIZE) });
  }, ROLL_MS);
}

/** Lance les dés non gardés. Renvoie faux s'il n'y a rien à lancer ou si un lancer est en cours. */
export function rollDice(random: () => number = Math.random): boolean {
  if (state.rolling || !hasFreeDie()) return false;
  land(random);
  return true;
}

/** Les dés roulent jusqu'à `stopShaking`, même si le lancer précédent ne s'est pas encore posé. */
export function startShaking(): boolean {
  if (state.shaking || !hasFreeDie()) return false;
  clearTimeout(timeout);
  set({ rolling: true, shaking: true });
  return true;
}

export function stopShaking(random: () => number = Math.random): boolean {
  if (!state.shaking) return false;
  land(random);
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDice(): DiceState {
  return useSyncExternalStore(subscribe, getDice);
}
