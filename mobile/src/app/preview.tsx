/**
 * Aperçu d'un thème pendant le développement, sans avoir à tout recréer à la main :
 * `plus1://preview?theme=cosmos&screen=game` (ou, dans Expo Go, `exp://…/--/preview?theme=cosmos&screen=game`).
 * `screen` vaut `home`, `game`, `settings`, `dice` ou `premium` (l'écran d'achat, visible une fois l'offre en vente). Des compteurs d'exemple sont créés s'il n'y en a aucun.
 * `screen=rounds&players=6` crée une feuille de manches avec ce nombre de joueurs.
 * `material=soie` applique une matière à l'essai (voir core/materials.ts), `material=none` la retire.
 * Hors développement, cette route renvoie simplement à l'accueil.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { isThemeId } from '../core/shared';
import { isMaterialId } from '../core/materials';
import { addTeam, createItem, getAppData, renameTeam, saveRound, scorePoint, setScoreMode, setTheme } from '../state/appData';
import { setMaterial } from '../state/material';

function seedDemo(): string {
  const belote = createItem('score', 'Belote du samedi', '');
  addTeam(belote);
  const [a, b, c] = getAppData().counters.find(counter => counter.id === belote)!.teams;
  renameTeam(belote, a.id, 'Nous');
  renameTeam(belote, b.id, 'Eux');
  renameTeam(belote, c.id, 'Les voisins');
  for (const [team, points] of [[a, 14], [b, 9], [c, 5]] as const) {
    for (let i = 0; i < points; i++) scorePoint(belote, team.id);
  }
  createItem('score', 'Fléchettes', '');
  createItem('timer', 'Sablier', '3');
  return belote;
}

function seedRounds(players: number): string {
  const id = createItem('score', 'Tarot', '');
  const teams = () => getAppData().counters.find(counter => counter.id === id)!.teams;
  while (teams().length < players) addTeam(id);
  const names = ['Léa', 'Tom', 'Zoé', 'Hugo', 'Inès', 'Malo', 'Jade', 'Noé'];
  teams().forEach((team, i) => renameTeam(id, team.id, names[i] ?? team.name));
  setScoreMode(id, 'rounds');
  // Au tarot, un joueur prend contre tous les autres : la somme d'une manche est nulle.
  for (const [taker, points] of [[0, 50], [1, 26], [2, -60], [3, 32], [0, -28], [1, 74]]) {
    const list = teams();
    const values = list.map((team, i) => [team.id, i === taker % list.length ? points * (list.length - 1) : -points]);
    saveRound(id, null, Object.fromEntries(values));
  }
  return id;
}

export default function Preview() {
  const { theme, screen = 'home', players, material } = useLocalSearchParams<{ theme?: string; screen?: string; players?: string; material?: string }>();

  useEffect(() => {
    if (!__DEV__) return;
    // L'écran d'achat montre le thème sans l'appliquer.
    if (isThemeId(theme) && screen !== 'premium') setTheme(theme);
    if (material) setMaterial(isMaterialId(material) ? material : null);
    if (screen === 'rounds') {
      router.replace({ pathname: '/counter/[id]', params: { id: seedRounds(Math.max(2, Number(players) || 4)) } });
      return;
    }
    const counters = getAppData().counters;
    const gameId = counters.find(counter => counter.mode && counter.teams.length > 2)?.id ?? seedDemo();
    if (screen === 'game') router.replace({ pathname: '/counter/[id]', params: { id: gameId } });
    else if (screen === 'settings') router.replace('/settings');
    else if (screen === 'dice') router.replace('/dice');
    else if (screen === 'premium') router.replace({ pathname: '/premium', params: { theme } });
    else router.replace('/');
  }, [theme, screen, players, material]);

  return __DEV__ ? null : <Redirect href="/" />;
}
