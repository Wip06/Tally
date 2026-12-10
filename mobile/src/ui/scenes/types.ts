import type { Palette } from '../../core/palettes';
import type { Size } from './random';

/** Une scène remplit l'écran : elle dessine ce qu'on voit derrière l'interface. */
export interface SceneProps extends Size {
  palette: Palette;
}

/** L'habillage d'une zone d'équipe, posé sur sa couleur. */
export interface SkinProps extends Size {
  /** Tiré de l'équipe : deux zones voisines n'ont pas le même motif. */
  seed: number;
  /** Zone claire, où le texte est foncé : le motif passe alors en foncé. */
  onLight: boolean;
}
