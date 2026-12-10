/**
 * Les thèmes premium : chacun a une scène animée derrière les écrans, et un habillage fixe
 * pour les zones d'équipe. Les thèmes gratuits gardent le motif simple de `Backdrop.tsx`.
 */
import type { ComponentType } from 'react';

import type { ThemeId } from '../../core/shared';
import { ArcadeScene, ArcadeSkin } from './Arcade';
import { BraiseScene, BraiseSkin } from './Braise';
import { CosmosScene, CosmosSkin } from './Cosmos';
import { FeutreScene, FeutreSkin } from './Feutre';
import { LagonScene, LagonSkin } from './Lagon';
import { ProvenceScene, ProvenceSkin } from './Provence';
import { SakuraScene, SakuraSkin } from './Sakura';
import { TerrainScene, TerrainSkin } from './Terrain';
import type { SceneProps, SkinProps } from './types';

export interface ThemeScene {
  Scene: ComponentType<SceneProps>;
  Skin: ComponentType<SkinProps>;
}

export const THEME_SCENES: Partial<Record<ThemeId, ThemeScene>> = {
  feutre: { Scene: FeutreScene, Skin: FeutreSkin },
  terrain: { Scene: TerrainScene, Skin: TerrainSkin },
  arcade: { Scene: ArcadeScene, Skin: ArcadeSkin },
  braise: { Scene: BraiseScene, Skin: BraiseSkin },
  provence: { Scene: ProvenceScene, Skin: ProvenceSkin },
  lagon: { Scene: LagonScene, Skin: LagonSkin },
  sakura: { Scene: SakuraScene, Skin: SakuraSkin },
  cosmos: { Scene: CosmosScene, Skin: CosmosSkin },
};
