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
  // Des métaux teintés francs, le sable en neutre.
  mercure: [
    '#ff5a5f', '#ff9a4a', '#ffd23f', '#9ddc5a',
    '#1dbf8a', '#12c6c9', '#4cc9f0', '#2f80ed',
    '#7a74f2', '#d65fd0', '#ff8fb1', '#f4e6c6',
  ],
  // Rubis, or, ivoire et cuir.
  velours: [
    '#d9423f', '#e9822f', '#e8b931', '#efe2b8',
    '#5fc27a', '#2fb5a0', '#5aa9e6', '#3b6fd4',
    '#8a6fe0', '#c2467f', '#f2a3b4', '#b9976a',
  ],
  // Les thèmes suivants n'existent que dans l'app.
  soie: [
    '#c4304f', '#c4572a', '#b9791f', '#7f8f2c',
    '#12765a', '#147a86', '#3b86b8', '#3a5cc8',
    '#6a45bb', '#9a3aa0', '#c44a86', '#7b7480',
  ],
  aurore: [
    '#ff5f6d', '#ff9350', '#ffd35a', '#b4f04e',
    '#3df5a0', '#2fe6d4', '#38c8ff', '#5a8bff',
    '#9a6bff', '#d565ff', '#ff5fa2', '#c4d6f0',
  ],
  encre: [
    '#c8372d', '#d0641f', '#c08a14', '#7f9a2a',
    '#1f7a63', '#1c8494', '#3f8fc4', '#24489c',
    '#5b3f9e', '#9a3a90', '#cc4f7c', '#5a5c66',
  ],
  kintsugi: [
    '#8f2f2a', '#97491f', '#8a6418', '#5f6b22',
    '#2c6249', '#1f6268', '#2f6f96', '#1f4e79',
    '#5b3a78', '#7a3270', '#93405f', '#55504c',
  ],
  opale: [
    '#ff8a8a', '#ffa679', '#ffd166', '#c5e27a',
    '#6fdcae', '#6fdcdc', '#66bdff', '#8aa4ff',
    '#b196ff', '#e08cf0', '#ff86ad', '#d5cfe4',
  ],
  abysses: [
    '#f2524a', '#ff7a45', '#e0a02c', '#8fb436',
    '#23b07a', '#12b5b0', '#2ea3e6', '#4a7dff',
    '#7a5cf0', '#b04fd8', '#e8559a', '#7f98a8',
  ],
  neon: [
    '#ff4f6d', '#ff8a3d', '#ffe14d', '#a6ff4d',
    '#3dffb5', '#3de0ff', '#4d9dff', '#8c6bff',
    '#d36bff', '#ff4fae', '#ff9ecf', '#c2f0ff',
  ],
  brume: [
    '#c63d2f', '#e07a1f', '#f2c14e', '#7d8f3c',
    '#2f7d6d', '#7fc3c9', '#6ea5d6', '#33579e',
    '#7a62b3', '#a63d6b', '#e99bae', '#9a6b45',
  ],
  manga: [
    '#e5383b', '#f77f00', '#f4c20d', '#6cbf3f',
    '#1fa566', '#12a5a5', '#2f9be0', '#1f5fd1',
    '#7b4fe0', '#c23fb4', '#ff6f9f', '#8a8790',
  ],
  village: [
    '#d8452f', '#f08030', '#e8b23a', '#8fae3e',
    '#3f9a62', '#2f9a97', '#4aa3d8', '#4668c8',
    '#7d5cc4', '#b04f9e', '#e8748c', '#b59a78',
  ],
  tokyo: [
    '#ff4d62', '#ff8a3d', '#ffd84d', '#9cf05a',
    '#36e6a0', '#35dcec', '#4da6ff', '#5b7bff',
    '#9a6bff', '#d85cff', '#ff5fae', '#c4d0f0',
  ],
  pixel: [
    '#f0525c', '#f58a3c', '#ffce4a', '#93d650',
    '#3cc983', '#35c4cc', '#4fa8f5', '#4f72ea',
    '#8a62ea', '#c758d6', '#f272a8', '#b8b4cc',
  ],
};
