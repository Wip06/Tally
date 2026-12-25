/** Préférences propres à l'app mobile. Enregistrées sur l'appareil, hors des sauvegardes partagées avec le site. */
import { useSyncExternalStore } from 'react';

// Installe localStorage avant la première lecture.
import '../core/shared';

export interface Prefs {
  haptics: boolean;
  keepAwake: boolean;
  confetti: boolean;
  /** À 2 équipes, retourne la zone du haut vers le joueur d'en face. */
  faceToFace: boolean;
  hints: boolean;
  backdrop: boolean;
  /** Thèmes animés. Éteint, leur décor reste, en image fixe : la batterie dure plus longtemps. */
  effects: boolean;
  shakeToRoll: boolean;
  /** En décompte, saisir sur la cible plutôt qu'au clavier. Retient le dernier choix. */
  dartboard: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  haptics: true,
  keepAwake: true,
  confetti: true,
  faceToFace: false,
  hints: true,
  backdrop: true,
  effects: true,
  shakeToRoll: true,
  dartboard: true,
};

const STORAGE_KEY = 'tally-mobile-prefs-v1';

function load(): Prefs {
  const prefs = { ...DEFAULT_PREFS };
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    for (const key of Object.keys(prefs) as (keyof Prefs)[]) {
      const value = (stored as Partial<Record<keyof Prefs, unknown>>)[key];
      if (typeof value === 'boolean') prefs[key] = value;
    }
  } catch (e) {
    console.warn('Préférences illisibles, valeurs par défaut.', e);
  }
  return prefs;
}

let current = load();
const listeners = new Set<() => void>();

export function getPrefs(): Prefs {
  return current;
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  current = { ...current, [key]: value };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, getPrefs);
}
