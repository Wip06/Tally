/**
 * Thèmes proposés dans l'app. Les autres existent dans le code partagé avec le site, avec leurs couleurs
 * et leurs décors, mais sont gardés pour l'offre premium : un thème offert ne se reprend jamais,
 * donc on ne le propose pas avant de le vendre.
 *
 * « Contraste » (couleurs adaptées aux daltoniens) reste gratuit par principe.
 */
import { MATERIAL_IDS } from './materials';
import { PREMIUM_THEMES_HIDDEN } from './premiumSwitch';
import { THEMES, THEME_IDS, type Theme, type ThemeId } from './shared';

export { PREMIUM_THEMES_HIDDEN };

export const FREE_THEME_IDS: readonly ThemeId[] = ['frappe', 'carnet', 'contraste', 'ardoise'];

/** Thèmes montrés dans les réglages : les gratuits, plus les premium (verrouillés) une fois l'offre en vente. */
export const AVAILABLE_THEME_IDS: readonly ThemeId[] = PREMIUM_THEMES_HIDDEN ? FREE_THEME_IDS : THEME_IDS;

const rank = (id: ThemeId) => (MATERIAL_IDS as readonly ThemeId[]).indexOf(id);
/** Les premium suivent l'ordre de MATERIAL_IDS. */
export const AVAILABLE_THEMES: readonly Theme[] = THEMES.filter(theme => AVAILABLE_THEME_IDS.includes(theme.id)).sort(
  (a, b) => rank(a.id) - rank(b.id),
);

export function isFreeTheme(id: ThemeId): boolean {
  return FREE_THEME_IDS.includes(id);
}

/** Le thème peut être appliqué : il est gratuit, ou premium et acheté. */
export function isAvailableTheme(id: ThemeId, premiumOwned = false): boolean {
  return isFreeTheme(id) || (!PREMIUM_THEMES_HIDDEN && premiumOwned);
}
