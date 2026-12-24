// Mise en forme et classement des parties terminées (portage de ../src/ui/history.ts).
import { locale, t } from '../i18n';
import { isLowestWinsEntry } from './options';
import { entryRounds, type GameMode } from './rounds';
import type { HistoryEntry, HistoryScore } from './shared';

export const MODE_LABELS: Record<GameMode, string> = t.modes;

export function entryModeLabel(entry: HistoryEntry): string | null {
  if (!entry.mode) return null;
  return MODE_LABELS[entry.mode === 'manual' && entryRounds(entry).length ? 'rounds' : entry.mode];
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${time}`;
}

export function formatLongDate(iso: string): string {
  const text = new Date(iso).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** Durée lisible : « moins d'une minute », « 38 min », « 1 h 05 ». */
export function formatDuration(startIso: string, endIso: string): string | null {
  const minutes = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes < 1) return t.history.underMinute;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

export interface RankedScore extends HistoryScore {
  rank: number;
}

/**
 * Trie du vainqueur au dernier (score, puis jeux en tennis) ;
 * les ex æquo partagent le même rang (1, 1, 3…).
 */
export function rankScores(entry: HistoryEntry): RankedScore[] {
  const sign = isLowestWinsEntry(entry) ? -1 : 1;
  const sorted = [...entry.scores].sort((a, b) => sign * (b.score - a.score) || (b.games ?? 0) - (a.games ?? 0));
  return sorted.map((s, i) => {
    const first = sorted.findIndex(o => o.score === s.score && (o.games ?? 0) === (s.games ?? 0));
    return { ...s, rank: (first === -1 ? i : first) + 1 };
  });
}

/** « Victoire de Nous avec 3 points d'avance », ou « Égalité entre A et B ». */
export function verdict(entry: HistoryEntry, ranked: RankedScore[]): string {
  const winners = ranked.filter(s => s.rank === 1);
  if (winners.length > 1) return t.history.tie(winners.map(w => w.name));
  const [winner, runnerUp] = ranked;
  if (!runnerUp) return t.history.wonAlone(winner.name);
  const lead = Math.abs(winner.score - runnerUp.score);
  return lead > 0 ? t.history.wonBy(winner.name, lead, entry.mode === 'tennis') : t.history.wonOnGames(winner.name);
}

export interface Standing {
  name: string;
  color: string;
  wins: number;
  played: number;
}

/** Victoires par nom d'équipe sur tout l'historique ; un ex æquo compte pour chacun. */
export function standings(history: readonly HistoryEntry[]): Standing[] {
  const byName = new Map<string, Standing>();
  for (const entry of history) {
    for (const { name, color } of entry.scores) {
      // L'historique commence par la partie la plus récente : sa couleur prime.
      const standing = byName.get(name) ?? { name, color, wins: 0, played: 0 };
      standing.played += 1;
      byName.set(name, standing);
    }
    for (const name of new Set(entry.winners.map(w => w.name))) {
      const standing = byName.get(name);
      if (standing) standing.wins += 1;
    }
  }
  return [...byName.values()].sort((a, b) => b.wins - a.wins || a.played - b.played || a.name.localeCompare(b.name, locale));
}
