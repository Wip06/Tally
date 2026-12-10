/**
 * « +1 Premium » : achat unique, qui débloque les thèmes premium.
 * L'état « acheté » est gardé sur l'appareil pour fonctionner sans réseau, et revérifié auprès du store
 * à chaque lancement. Tant que l'offre n'est pas en vente (PREMIUM_THEMES_HIDDEN), rien de tout cela
 * ne tourne et le store n'est jamais contacté.
 */
import { useSyncExternalStore } from 'react';

import { PREMIUM_THEMES_HIDDEN } from '../core/premiumSwitch';
// Installe localStorage avant la première lecture.
import '../core/shared';
import { getStore } from '../purchases';

/** Ce que l'écran doit dire après un achat ou une restauration. `null` : rien (ou annulé par l'utilisateur). */
export type PremiumNotice = 'pending' | 'restored' | 'nothingToRestore' | 'failed' | null;

export interface PremiumState {
  owned: boolean;
  /** Prix localisé, ou `null` tant que le store ne propose pas le produit. */
  price: string | null;
  busy: 'idle' | 'buying' | 'restoring';
  notice: PremiumNotice;
}

const STORAGE_KEY = 'tally-mobile-premium-v1';

function loadOwned(): boolean {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as { owned?: unknown }).owned === true;
  } catch {
    return false;
  }
}

let state: PremiumState = { owned: loadOwned(), price: null, busy: 'idle', notice: null };
const listeners = new Set<() => void>();

function update(patch: Partial<PremiumState>): void {
  if (patch.owned !== undefined && patch.owned !== state.owned) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ owned: patch.owned }));
  }
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
}

export function getPremium(): PremiumState {
  return state;
}

export function subscribePremium(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePremium(): PremiumState {
  return useSyncExternalStore(subscribePremium, getPremium);
}

let started = false;

/**
 * À appeler au lancement : relit le prix et les achats du compte, et écoute les achats confirmés en différé.
 * Si le store ne répond pas, on garde ce que l'on savait (un acheteur hors ligne garde son premium).
 */
export async function startPremium(): Promise<void> {
  if (PREMIUM_THEMES_HIDDEN || started) return;
  started = true;
  const store = getStore();
  if (!store) return;
  store.onGranted(() => update({ owned: true, notice: null }));
  await Promise.all([
    store.loadPrice().then(price => update({ price }), () => undefined),
    // Un achat remboursé ne figure plus parmi ceux du compte : le premium se referme.
    store.checkOwned().then(owned => update({ owned }), () => undefined),
  ]);
}

/** Retente le prix (écran ouvert hors ligne puis réseau revenu). */
export async function reloadPrice(): Promise<void> {
  if (PREMIUM_THEMES_HIDDEN) return;
  try {
    const price = await getStore()?.loadPrice();
    if (price !== undefined) update({ price });
  } catch {
    // Le store ne répond pas : on garde l'état actuel.
  }
}

/** Renvoie vrai quand le premium est acheté à la fin. */
export async function buyPremium(): Promise<boolean> {
  const store = getStore();
  if (PREMIUM_THEMES_HIDDEN || !store || state.busy !== 'idle') return state.owned;
  update({ busy: 'buying', notice: null });
  try {
    const result = await store.buy();
    if (result === 'purchased') update({ owned: true, busy: 'idle' });
    else update({ busy: 'idle', notice: result === 'pending' ? 'pending' : null });
  } catch (error) {
    console.warn('Achat impossible.', error);
    update({ busy: 'idle', notice: 'failed' });
  }
  return state.owned;
}

/** « Restaurer mes achats » : retrouve l'achat fait sur un autre appareil ou avant une réinstallation. */
export async function restorePremium(): Promise<boolean> {
  const store = getStore();
  if (PREMIUM_THEMES_HIDDEN || !store || state.busy !== 'idle') return state.owned;
  update({ busy: 'restoring', notice: null });
  try {
    const owned = await store.restore();
    update(owned ? { owned: true, busy: 'idle', notice: 'restored' } : { busy: 'idle', notice: 'nothingToRestore' });
  } catch (error) {
    console.warn('Restauration impossible.', error);
    update({ busy: 'idle', notice: 'failed' });
  }
  return state.owned;
}

export function clearPremiumNotice(): void {
  if (state.notice !== null) update({ notice: null });
}

/** Pour les tests : revient à l'état d'un premier lancement. */
export function resetPremiumForTests(owned = false): void {
  started = false;
  localStorage.removeItem(STORAGE_KEY);
  state = { owned, price: null, busy: 'idle', notice: null };
  listeners.forEach(listener => listener());
}
