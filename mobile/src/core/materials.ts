/** Les sept matières vivantes : noms, couleurs d'interface et couleurs de joueur. */
import { PALETTES, type Palette } from './palettes';
import type { ThemeId } from './shared';
import { MOBILE_TEAM_COLORS } from './teamColors';

export const MATERIAL_IDS = ['soie', 'aurore', 'encre', 'kintsugi', 'opale', 'abysses', 'braise'] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

export interface Material {
  name: string;
  palette: Palette;
  /** Couleur du texte sur les zones, et halo qui le détache de la matière. */
  ink: string;
  halo: string;
  /** Finesse du dessin par rapport à l'écran, de 0 à 1 : une matière floue n'a pas besoin de tous ses points. */
  quality: number;
  /** Écriture des scores. Polices du système (iOS) pour l'essai. */
  font: { fontFamily: string; fontWeight: '400' | '500' | '600' | '700' };
  /** 12 couleurs de joueur, dans le même ordre de teinte que les autres thèmes (voir teamColors.ts). */
  teamColors: readonly string[];
}

const LIGHT = { ink: '#ffffff', halo: 'rgba(0, 0, 0, 0.6)' } as const;

export const MATERIALS: Record<MaterialId, Material> = {
  soie: {
    name: 'Soie',
    quality: 0.5,
    ...LIGHT,
    font: { fontFamily: 'Didot', fontWeight: '700' },
    palette: {
      dark: true, bg1: '#171316', bg2: '#0f0c0e', surface: '#2a2328', border: '#4a3f46',
      text: '#eadfe4', textStrong: '#ffffff', textMuted: '#b8a9b1',
      primary: '#e8c9a0', primaryContrast: '#2a1d14', danger: '#e8637a', dangerContrast: '#1c0a0f',
      gold: '#e8c98a', inkDark: '#171316', overlay: 'rgba(10, 7, 9, 0.6)', art1: '#c4304f', art3: '#3a5cc8',
    },
    teamColors: ['#c4304f', '#c4572a', '#b9791f', '#7f8f2c', '#12765a', '#147a86', '#3b86b8', '#3a5cc8', '#6a45bb', '#9a3aa0', '#c44a86', '#7b7480'],
  },
  aurore: {
    name: 'Aurore',
    quality: 0.45,
    ...LIGHT,
    font: { fontFamily: 'Avenir Next', fontWeight: '400' },
    palette: {
      dark: true, bg1: '#071020', bg2: '#040a16', surface: '#12203a', border: '#27405f',
      text: '#d6e8f5', textStrong: '#ffffff', textMuted: '#93adc4',
      primary: '#4df0ac', primaryContrast: '#04231a', danger: '#ff7a94', dangerContrast: '#2a0610',
      gold: '#ffe08a', inkDark: '#071020', overlay: 'rgba(2, 6, 14, 0.6)', art1: '#3df5a0', art3: '#b46bff',
    },
    teamColors: ['#ff5f6d', '#ff9350', '#ffd35a', '#b4f04e', '#3df5a0', '#2fe6d4', '#38c8ff', '#5a8bff', '#9a6bff', '#d565ff', '#ff5fa2', '#c4d6f0'],
  },
  encre: {
    name: 'Encre',
    quality: 0.6,
    ink: '#15161b',
    halo: 'rgba(255, 255, 255, 0.65)',
    font: { fontFamily: 'Hiragino Mincho ProN', fontWeight: '600' },
    palette: {
      dark: false, bg1: '#f1f0ec', bg2: '#e4e3de', surface: '#fbfbf9', border: '#cfcec8',
      text: '#26272e', textStrong: '#111216', textMuted: '#5e606a',
      primary: '#24489c', primaryContrast: '#ffffff', danger: '#b92f26', dangerContrast: '#ffffff',
      gold: '#c07a14', inkDark: '#15161b', overlay: 'rgba(20, 21, 27, 0.4)', art1: '#24489c', art3: '#c8372d',
    },
    teamColors: ['#c8372d', '#d0641f', '#c08a14', '#7f9a2a', '#1f7a63', '#1c8494', '#3f8fc4', '#24489c', '#5b3f9e', '#9a3a90', '#cc4f7c', '#5a5c66'],
  },
  kintsugi: {
    name: 'Kintsugi',
    quality: 0.65,
    ink: '#fff6e2',
    halo: 'rgba(0, 0, 0, 0.6)',
    font: { fontFamily: 'Cochin', fontWeight: '700' },
    palette: {
      dark: true, bg1: '#161514', bg2: '#0e0d0d', surface: '#292624', border: '#57493a',
      text: '#eee3d0', textStrong: '#fff6e2', textMuted: '#b8a88e',
      primary: '#e6b655', primaryContrast: '#291b06', danger: '#e2705c', dangerContrast: '#230b06',
      gold: '#f3c765', inkDark: '#161514', overlay: 'rgba(8, 7, 7, 0.6)', art1: '#e6b655', art3: '#1f4e79',
    },
    teamColors: ['#8f2f2a', '#97491f', '#8a6418', '#5f6b22', '#2c6249', '#1f6268', '#2f6f96', '#1f4e79', '#5b3a78', '#7a3270', '#93405f', '#55504c'],
  },
  opale: {
    name: 'Opale',
    quality: 0.34,
    ink: '#2b2350',
    halo: 'rgba(255, 255, 255, 0.65)',
    font: { fontFamily: 'Arial Rounded MT Bold', fontWeight: '400' },
    palette: {
      dark: false, bg1: '#f6f3fb', bg2: '#eae5f5', surface: '#ffffff', border: '#d8d0ea',
      text: '#3a3262', textStrong: '#211a45', textMuted: '#686089',
      primary: '#6a4fd0', primaryContrast: '#ffffff', danger: '#c73863', dangerContrast: '#ffffff',
      gold: '#e8a53a', inkDark: '#2b2350', overlay: 'rgba(43, 35, 80, 0.35)', art1: '#ff86ad', art3: '#66bdff',
    },
    teamColors: ['#ff8a8a', '#ffa679', '#ffd166', '#c5e27a', '#6fdcae', '#6fdcdc', '#66bdff', '#8aa4ff', '#b196ff', '#e08cf0', '#ff86ad', '#d5cfe4'],
  },
  abysses: {
    name: 'Abysses',
    quality: 0.5,
    ...LIGHT,
    font: { fontFamily: 'Futura', fontWeight: '500' },
    palette: {
      dark: true, bg1: '#04222f', bg2: '#021520', surface: '#0c3444', border: '#1f5566',
      text: '#d5eef2', textStrong: '#ffffff', textMuted: '#8fb9c4',
      primary: '#4fe0d2', primaryContrast: '#03272a', danger: '#ff7f68', dangerContrast: '#2b0b05',
      gold: '#ffd77a', inkDark: '#04222f', overlay: 'rgba(1, 12, 19, 0.6)', art1: '#12b5b0', art3: '#4a7dff',
    },
    teamColors: ['#f2524a', '#ff7a45', '#e0a02c', '#8fb436', '#23b07a', '#12b5b0', '#2ea3e6', '#4a7dff', '#7a5cf0', '#b04fd8', '#e8559a', '#7f98a8'],
  },
  braise: {
    name: 'Braise',
    quality: 0.42,
    ...LIGHT,
    font: { fontFamily: 'Avenir Next', fontWeight: '700' },
    palette: PALETTES.braise,
    teamColors: MOBILE_TEAM_COLORS.braise!,
  },
};

/** Thèmes dont le décor et les zones sont une matière. Les autres matières ne sont encore qu'à l'essai. */
export const THEME_MATERIALS: Partial<Record<ThemeId, MaterialId>> = { braise: 'braise' };

export const isMaterialId = (value: unknown): value is MaterialId => MATERIAL_IDS.includes(value as MaterialId);
