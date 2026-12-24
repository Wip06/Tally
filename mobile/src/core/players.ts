/**
 * Joueurs habituels : les noms déjà donnés à une équipe, dans les compteurs et leur historique.
 * Rien de plus n'est enregistré : supprimer un compteur oublie les noms qu'il était seul à porter.
 */
import { t } from '../i18n';
import type { Counter } from './shared';

export const MAX_SUGGESTIONS = 12;

const keyOf = (name: string) => name.trim().toLocaleLowerCase();

/** Noms donnés par l'app, dans l'une ou l'autre langue : ce ne sont pas des joueurs. */
const GENERIC = /^(équipe|team|joueur|player) \d+$/i;
const DEFAULTS = new Set(['nous', 'eux', 'us', 'them', keyOf(t.defaults.unnamed)]);

/** Noms à proposer dans `counterId`, du plus utilisé au moins utilisé, sans ceux qui y jouent déjà. */
export function usualPlayers(counters: readonly Counter[], counterId: string): string[] {
  const here = new Set(counters.find(c => c.id === counterId)?.teams.map(team => keyOf(team.name)));
  const known = new Map<string, { name: string; uses: number }>();
  const add = (raw: unknown) => {
    const name = typeof raw === 'string' ? raw.trim() : '';
    const key = keyOf(name);
    if (!name || here.has(key) || DEFAULTS.has(key) || GENERIC.test(name)) return;
    const player = known.get(key) ?? { name, uses: 0 };
    player.uses += 1;
    known.set(key, player);
  };
  for (const counter of counters) {
    counter.teams.forEach(team => add(team.name));
    counter.history?.forEach(entry => entry.scores?.forEach(score => add(score.name)));
  }
  return [...known.values()]
    .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))
    .slice(0, MAX_SUGGESTIONS)
    .map(player => player.name);
}
