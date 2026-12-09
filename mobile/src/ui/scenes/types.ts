import type { Palette } from '../../core/palettes';
import type { Size } from './random';

/** Une scène remplit l'écran : elle dessine ce qu'on voit derrière l'interface. */
export interface SceneProps extends Size {
  palette: Palette;
}
