/**
 * Habillage des zones d'équipe : un relief et un motif discrets par-dessus la couleur de l'équipe,
 * pour que le thème se voie aussi pendant la partie. Fixe, donc sans coût à l'usage.
 * Chaque thème premium dessine le sien, dans son fichier.
 */
import { useAppData } from '../../state/appData';
import { usePrefs } from '../../state/prefs';
import { THEME_SCENES } from './index';
import { seedOf } from './random';

export function ZoneSkin({ width, height, teamId, onLight }: { width: number; height: number; teamId: string; onLight: boolean }) {
  const { themeId } = useAppData();
  const { backdrop } = usePrefs();
  const Skin = THEME_SCENES[themeId]?.Skin;
  if (!Skin || !backdrop || width <= 0 || height <= 0) return null;
  return <Skin width={width} height={height} seed={seedOf(teamId)} onLight={onLight} />;
}
