/**
 * Point d'entrée unique vers la logique partagée avec le site (../../../src).
 * Le reste de l'app mobile passe par ici et n'importe jamais ../src directement.
 *
 * Le site enregistre ses données dans `localStorage` : on en fournit une version synchrone
 * adossée à SQLite. Cet import doit rester le premier, avant tout module qui lit le stockage.
 */
import 'expo-sqlite/localStorage/install';

import * as backup from '../../../src/backup';
import { THEME_STORAGE_KEY } from '../../../src/constants';
import * as site from '../../../src/themes';
import type { Counter } from '../../../src/types';
import { MOBILE_TEAM_COLORS } from './teamColors';

/** Thèmes premium qui n'existent que dans l'app. Leur décor est une matière vivante, comme celui des autres premium (materials.ts). */
const APP_THEMES = [
  { id: 'soie', name: 'Soie', mood: 'Une étoffe qui ondule sous la lumière.' },
  { id: 'aurore', name: 'Aurore', mood: 'Des voiles de lumière dans le ciel du Nord.' },
  { id: 'encre', name: 'Encre', mood: "L'encre qui se déploie dans l'eau. Thème clair." },
  { id: 'kintsugi', name: 'Kintsugi', mood: "La céramique réparée à l'or." },
  { id: 'opale', name: 'Opale', mood: 'Des reflets de nacre. Thème clair.' },
  { id: 'abysses', name: 'Abysses', mood: 'Les lueurs du fond des mers.' },
  { id: 'neon', name: 'Néon', mood: 'Des fils de lumière dans du verre noir.' },
  { id: 'mercure', name: 'Mercure', mood: 'Un métal liquide qui reflète la lumière.' },
  { id: 'velours', name: 'Velours', mood: "Un tissu profond, bordé d'un filet d'or." },
  { id: 'brume', name: 'Brume', mood: "Des collines à l'heure dorée. Thème clair." },
  { id: 'manga', name: 'Manga', mood: 'Trames de points et lignes de vitesse. Thème clair.' },
  { id: 'village', name: 'Village', mood: 'Des toits colorés au pied de la falaise, en plein soleil. Thème clair.' },
  { id: 'tokyo', name: 'Tokyo', mood: 'La ville la nuit, sous la pluie et les enseignes.' },
  { id: 'pixel', name: 'Pixel', mood: 'Cœurs, gemmes et potions des vieux jeux vidéo.' },
] as const;

/** Thèmes du site que l'app ne propose pas : elle les remplace par les siens. */
const SITE_ONLY = ['feutre', 'terrain', 'arcade', 'provence', 'lagon'] as const;

export type ThemeId = Exclude<site.ThemeId, (typeof SITE_ONLY)[number]> | (typeof APP_THEMES)[number]['id'];
/** L'app ne dessine pas l'icône du site. */
export type Theme = Omit<site.Theme, 'id' | 'icon'> & { id: ThemeId };
export type ParsedBackup = { ok: true; counters: unknown[]; theme: ThemeId | null } | { ok: false; error: string };

// Le code du site cherche les thèmes dans ses deux listes : on y ajoute ceux de l'app,
// et on en retire ceux qu'elle ne propose pas.
// Ces exports remplacent ceux du site plus bas, avec le type élargi.
export const THEMES = site.THEMES as unknown as Theme[];
export const THEME_IDS = site.THEME_IDS as unknown as ThemeId[];
export const DEFAULT_THEME_ID: ThemeId = site.DEFAULT_THEME_ID as ThemeId;
export const isThemeId = site.isThemeId as (value: unknown) => value is ThemeId;
export const getTheme = site.getTheme as unknown as (id: ThemeId) => Theme;
export const currentTheme = site.currentTheme as unknown as () => Theme;
export const setCurrentTheme = site.setCurrentTheme as (id: ThemeId) => void;
export const createBackup = backup.createBackup as (counters: readonly Counter[], theme: ThemeId) => string;
export const parseBackup = backup.parseBackup as (text: string) => ParsedBackup;

if (!isThemeId(APP_THEMES[0].id)) {
  for (const id of SITE_ONLY) {
    const place = site.THEME_IDS.indexOf(id);
    THEME_IDS.splice(place, 1);
    THEMES.splice(place, 1);
  }
  THEME_IDS.push(...APP_THEMES.map(theme => theme.id));
  THEMES.push(...APP_THEMES.map(theme => ({ ...theme, teamColors: MOBILE_TEAM_COLORS[theme.id]! })));
  // Le site a lu le thème enregistré avant cet ajout : il n'a pas pu reconnaître ceux de l'app.
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (isThemeId(stored) && stored !== currentTheme().id) setCurrentTheme(stored);
}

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
