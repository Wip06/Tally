/**
 * Thèmes proposés dans l'app. Les autres existent dans le code partagé avec le site, avec leurs couleurs
 * et leurs décors, mais sont gardés pour une offre premium : un thème offert ne se reprend jamais,
 * donc on ne le propose pas avant de le vendre.
 *
 * « Contraste » (couleurs adaptées aux daltoniens) reste gratuit par principe.
 */
import { THEMES, THEME_IDS, type Theme, type ThemeId } from './shared';

/**
 * `true` : seuls les thèmes gratuits sont proposés (version publiée).
 * À mettre à `false` uniquement pour essayer tous les thèmes dans un build de test ; les tests qui
 * vérifient la restriction ne tournent que lorsqu'elle est active.
 */
export const PREMIUM_THEMES_HIDDEN = true;

const FREE_THEME_IDS: readonly ThemeId[] = ['frappe', 'carnet', 'contraste', 'ardoise'];

export const AVAILABLE_THEME_IDS: readonly ThemeId[] = PREMIUM_THEMES_HIDDEN ? FREE_THEME_IDS : THEME_IDS;

export const AVAILABLE_THEMES: readonly Theme[] = THEMES.filter(theme => AVAILABLE_THEME_IDS.includes(theme.id));

export function isAvailableTheme(id: ThemeId): boolean {
  return AVAILABLE_THEME_IDS.includes(id);
}
