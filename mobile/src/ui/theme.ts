import { PALETTES, type Palette } from '../core/palettes';
import { useAppData } from '../state/appData';
import { materialOf, type MaterialId } from '../core/materials';
import { useMaterialId } from '../state/material';
import { usePrefs } from '../state/prefs';

export function usePalette(): Palette {
  const { themeId } = useAppData();
  const trial = useMaterialId();
  return PALETTES[trial ?? themeId];
}

/** Matière à dessiner : celle à l'essai, sinon celle du thème. `null` si le thème est gratuit ou si le décor est coupé. */
export function useActiveMaterial(): MaterialId | null {
  const { themeId } = useAppData();
  const trial = useMaterialId();
  const { backdrop } = usePrefs();
  return backdrop ? (trial ?? materialOf(themeId)) : null;
}

export const RADIUS = { sm: 10, md: 16, lg: 24 } as const;
