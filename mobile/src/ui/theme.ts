import { PALETTES, type Palette } from '../core/palettes';
import { useAppData } from '../state/appData';
import { useMaterial } from '../state/material';

export function usePalette(): Palette {
  const { themeId } = useAppData();
  return useMaterial()?.palette ?? PALETTES[themeId];
}

export const RADIUS = { sm: 10, md: 16, lg: 24 } as const;
