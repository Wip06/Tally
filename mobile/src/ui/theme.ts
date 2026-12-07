import { PALETTES, type Palette } from '../core/palettes';
import { useAppData } from '../state/appData';

export function usePalette(): Palette {
  return PALETTES[useAppData().themeId];
}

export const RADIUS = { sm: 10, md: 16, lg: 24 } as const;
