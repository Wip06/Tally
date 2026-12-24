/**
 * Les sept matières vivantes. Chacune est un thème premium du même nom : ses couleurs sont avec celles
 * des autres thèmes (palettes.ts, teamColors.ts), ses textes et sa place dans la liste dans shared.ts.
 */
import { Platform } from 'react-native';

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
  /** Écriture des scores, avec les polices du système. */
  font: { fontFamily: string; fontWeight: '400' | '500' | '600' | '700' };
  /** 12 couleurs de joueur, dans le même ordre de teinte que les autres thèmes (voir teamColors.ts). */
  teamColors: readonly string[];
}

type Weight = Material['font']['fontWeight'];
/** Android n'a pas les polices d'iOS : on y prend la plus proche de celles que tout téléphone possède. */
const font = (ios: string, android: string, fontWeight: Weight) => ({ fontFamily: Platform.OS === 'ios' ? ios : android, fontWeight });

const LIGHT = { ink: '#ffffff', halo: 'rgba(0, 0, 0, 0.6)' } as const;

export const MATERIALS: Record<MaterialId, Material> = {
  soie: {
    name: 'Soie',
    quality: 0.5,
    ...LIGHT,
    font: font('Didot', 'serif', '700'),
    palette: PALETTES.soie,
    teamColors: MOBILE_TEAM_COLORS.soie!,
  },
  aurore: {
    name: 'Aurore',
    quality: 0.45,
    ...LIGHT,
    font: font('Avenir Next', 'sans-serif-light', '400'),
    palette: PALETTES.aurore,
    teamColors: MOBILE_TEAM_COLORS.aurore!,
  },
  encre: {
    name: 'Encre',
    quality: 0.6,
    ink: '#15161b',
    halo: 'rgba(255, 255, 255, 0.65)',
    font: font('Hiragino Mincho ProN', 'serif', '600'),
    palette: PALETTES.encre,
    teamColors: MOBILE_TEAM_COLORS.encre!,
  },
  kintsugi: {
    name: 'Kintsugi',
    quality: 0.65,
    ink: '#fff6e2',
    halo: 'rgba(0, 0, 0, 0.6)',
    font: font('Cochin', 'serif', '700'),
    palette: PALETTES.kintsugi,
    teamColors: MOBILE_TEAM_COLORS.kintsugi!,
  },
  opale: {
    name: 'Opale',
    quality: 0.34,
    ink: '#2b2350',
    halo: 'rgba(255, 255, 255, 0.65)',
    font: font('Arial Rounded MT Bold', 'sans-serif-medium', '400'),
    palette: PALETTES.opale,
    teamColors: MOBILE_TEAM_COLORS.opale!,
  },
  abysses: {
    name: 'Abysses',
    quality: 0.5,
    ...LIGHT,
    font: font('Futura', 'sans-serif-condensed', '500'),
    palette: PALETTES.abysses,
    teamColors: MOBILE_TEAM_COLORS.abysses!,
  },
  braise: {
    name: 'Braise',
    quality: 0.42,
    ...LIGHT,
    font: font('Avenir Next', 'sans-serif', '700'),
    palette: PALETTES.braise,
    teamColors: MOBILE_TEAM_COLORS.braise!,
  },
};

export const isMaterialId = (value: unknown): value is MaterialId => MATERIAL_IDS.includes(value as MaterialId);

/** Matière d'un thème, ou `null` s'il a un motif ou une scène dessinée. */
export const materialOf = (themeId: ThemeId): MaterialId | null => (isMaterialId(themeId) ? themeId : null);
