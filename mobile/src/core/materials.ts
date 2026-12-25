/**
 * Les matières vivantes. Chacune est le décor d'un thème premium du même nom. Leur dessin est dans
 * materialShaders.ts, leurs couleurs avec celles des autres thèmes (palettes.ts, teamColors.ts, shared.ts).
 */
import { Platform } from 'react-native';

import type { ThemeId } from './shared';

/** Dans l'ordre où les réglages présentent ces thèmes. */
export const MATERIAL_IDS = [
  'soie', 'aurore', 'encre', 'kintsugi', 'opale', 'abysses', 'braise',
  'cosmos', 'neon', 'mercure', 'velours', 'sakura', 'brume',
  'manga', 'village', 'tokyo', 'pixel',
] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

export interface Material {
  /** Couleur du texte sur les zones, et halo qui le détache de la matière. */
  ink: string;
  halo: string;
  /** Finesse du dessin par rapport à l'écran, de 0 à 1 : une matière floue n'a pas besoin de tous ses points. */
  quality: number;
  /** Écriture des scores, avec les polices du système. */
  font: { fontFamily: string; fontWeight: '400' | '500' | '600' | '700' };
}

type Weight = Material['font']['fontWeight'];
/** Android n'a pas les polices d'iOS : on y prend la plus proche de celles que tout téléphone possède. */
const font = (ios: string, android: string, fontWeight: Weight) => ({ fontFamily: Platform.OS === 'ios' ? ios : android, fontWeight });

const BLACK = 'rgba(0, 0, 0, 0.6)';
const WHITE = 'rgba(255, 255, 255, 0.65)';
const LIGHT = { ink: '#ffffff', halo: BLACK } as const;

export const MATERIALS: Record<MaterialId, Material> = {
  soie: { quality: 0.5, ...LIGHT, font: font('Didot', 'serif', '700') },
  aurore: { quality: 0.45, ...LIGHT, font: font('Avenir Next', 'sans-serif-light', '400') },
  encre: { quality: 0.6, ink: '#15161b', halo: WHITE, font: font('Hiragino Mincho ProN', 'serif', '600') },
  kintsugi: { quality: 0.65, ink: '#fff6e2', halo: BLACK, font: font('Cochin', 'serif', '700') },
  opale: { quality: 0.34, ink: '#2b2350', halo: WHITE, font: font('Arial Rounded MT Bold', 'sans-serif-medium', '400') },
  abysses: { quality: 0.5, ...LIGHT, font: font('Futura', 'sans-serif-condensed', '500') },
  braise: { quality: 0.42, ...LIGHT, font: font('Avenir Next', 'sans-serif', '700') },
  cosmos: { quality: 0.45, ...LIGHT, font: font('Optima', 'sans-serif-light', '700') },
  neon: { quality: 0.75, ...LIGHT, font: font('Avenir Next', 'sans-serif-light', '500') },
  mercure: { quality: 0.45, ...LIGHT, font: font('Gill Sans', 'sans-serif-medium', '600') },
  velours: { quality: 0.6, ink: '#fff6e6', halo: BLACK, font: font('Bodoni 72', 'serif', '700') },
  sakura: { quality: 0.6, ink: '#4a1530', halo: WHITE, font: font('Hiragino Maru Gothic ProN', 'sans-serif-light', '400') },
  brume: { quality: 0.6, ink: '#33231a', halo: WHITE, font: font('Baskerville', 'serif', '700') },
  manga: { quality: 0.8, ink: '#17151c', halo: WHITE, font: font('Avenir Next Condensed', 'sans-serif-condensed', '700') },
  village: { quality: 0.6, ink: '#ffffff', halo: 'rgba(20, 24, 40, 0.95)', font: font('Avenir Next Condensed', 'sans-serif-condensed', '700') },
  tokyo: { quality: 0.7, ...LIGHT, font: font('DIN Condensed', 'sans-serif-condensed', '700') },
  pixel: { quality: 0.8, ...LIGHT, font: font('Menlo', 'monospace', '700') },
};

export const isMaterialId = (value: unknown): value is MaterialId => MATERIAL_IDS.includes(value as MaterialId);

/** Matière d'un thème, ou `null` pour les thèmes gratuits. */
export const materialOf = (themeId: ThemeId): MaterialId | null => (isMaterialId(themeId) ? themeId : null);
