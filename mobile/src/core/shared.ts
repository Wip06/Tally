/**
 * Point d'entrée unique vers la logique partagée avec le site (../../../src).
 * Le reste de l'app mobile passe par ici et n'importe jamais ../src directement.
 *
 * Le site enregistre ses données dans `localStorage` : on en fournit une version synchrone
 * adossée à SQLite. Cet import doit rester le premier, avant tout module qui lit le stockage.
 */
import 'expo-sqlite/localStorage/install';

import { THEMES } from '../../../src/themes';
import { MOBILE_TEAM_COLORS } from './teamColors';

// Palettes d'équipe de l'app : on remplace les couleurs sur les objets du thème eux-mêmes
// (le thème courant du site pointe vers ces mêmes objets). Le site, lui, n'est pas touché.
for (const theme of THEMES) {
  const colors = MOBILE_TEAM_COLORS[theme.id];
  if (colors) theme.teamColors = colors;
}

export * from '../../../src/backup';
export * from '../../../src/color';
export * from '../../../src/constants';
export * from '../../../src/scoring';
export * from '../../../src/store';
export * from '../../../src/themes';
export * from '../../../src/types';
