/**
 * Aperçu d'un thème pendant le développement, sans avoir à tout recréer à la main :
 * `plus1://preview?theme=cosmos&screen=game` (ou, dans Expo Go, `exp://…/--/preview?theme=cosmos&screen=game`).
 * `screen` vaut `home`, `game`, `settings`, `dice` ou `premium` (l'écran d'achat, visible une fois l'offre en vente). Des compteurs d'exemple sont créés s'il n'y en a aucun.
 * Hors développement, cette route renvoie simplement à l'accueil.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { isThemeId } from '../core/shared';
import { addTeam, createItem, getAppData, renameTeam, scorePoint, setTheme } from '../state/appData';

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

export default function Preview() {
  const { theme, screen = 'home' } = useLocalSearchParams<{ theme?: string; screen?: string }>();

  useEffect(() => {
    if (!__DEV__) return;
    // L'écran d'achat montre le thème sans l'appliquer.
    if (isThemeId(theme) && screen !== 'premium') setTheme(theme);
    const counters = getAppData().counters;
    const gameId = counters.find(counter => counter.mode && counter.teams.length > 2)?.id ?? seedDemo();
    if (screen === 'game') router.replace({ pathname: '/counter/[id]', params: { id: gameId } });
    else if (screen === 'settings') router.replace('/settings');
    else if (screen === 'dice') router.replace('/dice');
    else if (screen === 'premium') router.replace({ pathname: '/premium', params: { theme } });
    else router.replace('/');
  }, [theme, screen]);

  return __DEV__ ? null : <Redirect href="/" />;
}
