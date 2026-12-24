/**
 * Couleurs d'équipe propres à l'app mobile, pour les thèmes premium dont la palette du site
 * (../../../src/themes.ts) est trop pastel pour de grandes zones de jeu.
 *
 * Le site garde les siennes : `shared.ts` ne remplace les couleurs qu'ici, dans l'app.
 * Chaque liste a 12 couleurs, dans le même ordre de teinte que les autres thèmes
 * (rouge, orange, jaune, vert clair, vert, turquoise, ciel, bleu, violet, magenta, rose, neutre) :
 * en changeant de thème, une équipe garde sa « place » de couleur.
 */
import type { ThemeId } from './shared';

export const MOBILE_TEAM_COLORS: Partial<Record<ThemeId, readonly string[]>> = {
  // Des joyaux dans la nuit : plus saturés, qui ressortent sur le fond sombre.
  cosmos: [
    '#f2546e', '#ff8a3d', '#ffcf5a', '#a7e46c',
    '#2fd3a0', '#2ec9d6', '#6fc6ff', '#4a7bf5',
    '#8a5cf6', '#d24fd9', '#ff82bd', '#c8d0ea',
  ],
  // Des flammes de toutes les couleurs, et la cendre en neutre.
  braise: [
    '#ff4630', '#ff7a26', '#ffb02e', '#a8d62f',
    '#2fd07c', '#1fc9c4', '#3aa8ff', '#4a6dff',
    '#8f5cff', '#d24ff0', '#ff4f96', '#c9b8ac',
  ],
  // Corail, mangue, lagune, orchidée : des tons tropicaux francs, le sable en neutre.
  lagon: [
    '#ff5a5f', '#ff9a4a', '#ffd23f', '#9ddc5a',
    '#1dbf8a', '#12c6c9', '#4cc9f0', '#2f80ed',
    '#7a74f2', '#d65fd0', '#ff8fb1', '#f4e6c6',
  ],
  // Rubis, or, ivoire et cuir : l'ambiance d'une table de casino.
  feutre: [
    '#d9423f', '#e9822f', '#e8b931', '#efe2b8',
    '#5fc27a', '#2fb5a0', '#5aa9e6', '#3b6fd4',
    '#8a6fe0', '#c2467f', '#f2a3b4', '#b9976a',
  ],
};
