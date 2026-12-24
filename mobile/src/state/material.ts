/**
 * Matière à l'essai, par-dessus le thème choisi. Réservé au développement : dans une version
 * construite pour l'App Store, `getMaterialId` renvoie toujours `null`.
 */
import { useSyncExternalStore } from 'react';

// Installe localStorage avant la première lecture.
import '../core/shared';
import { isMaterialId, MATERIALS, type Material, type MaterialId } from '../core/materials';

const STORAGE_KEY = 'tally-mobile-material-trial';
const stored = __DEV__ ? localStorage.getItem(STORAGE_KEY) : null;
let current: MaterialId | null = isMaterialId(stored) ? stored : null;
const listeners = new Set<() => void>();

export function getMaterialId(): MaterialId | null {
  return __DEV__ ? current : null;
}

export function setMaterial(id: MaterialId | null): void {
  if (!__DEV__) return;
  current = id;
  if (id) localStorage.setItem(STORAGE_KEY, id);
  else localStorage.removeItem(STORAGE_KEY);
  listeners.forEach(listener => listener());
}

export function subscribeMaterial(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMaterialId(): MaterialId | null {
  return useSyncExternalStore(subscribeMaterial, getMaterialId);
}

export function useMaterial(): Material | null {
  const id = useMaterialId();
  return id && MATERIALS[id];
}
