/**
 * Habillage des zones d'équipe : un relief et un motif discrets par-dessus la couleur de l'équipe,
 * pour que le thème se voie aussi pendant la partie. Fixe, donc sans coût à l'usage.
 */
import { memo, useMemo, type ComponentType } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { ThemeId } from '../../core/shared';
import { useAppData } from '../../state/appData';
import { usePrefs } from '../../state/prefs';
import { noise, seedOf } from './random';

interface SkinProps {
  width: number;
  height: number;
  seed: number;
  /** Zone claire, où le texte est foncé : le motif passe alors en foncé. */
  onLight: boolean;
}

const fill = StyleSheet.absoluteFill;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const sparklePath = (x: number, y: number, s: number) => {
  const k = s * 0.16;
  return `M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`;
};

const CosmosSkin = memo(function CosmosSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#0a0f24' : '#ffffff';
  const stars = useMemo(
    () =>
      Array.from({ length: clamp(Math.round((width * height) / 6500), 12, 48) }, (_, i) => ({
        x: noise(seed + i * 3) * width,
        y: noise(seed + i * 3 + 1) * height,
        r: 0.5 + noise(seed + i * 3 + 2) * 0.9,
        alpha: 0.25 + noise(seed + i + 200) * 0.55,
      })),
    [width, height, seed],
  );
  const reach = Math.min(width, height);
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zc-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.26 : 0.18} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#0a0f24" stopOpacity={onLight ? 0.2 : 0.34} />
        </LinearGradient>
        <RadialGradient id="zc-glow" cx="0.12" cy="0" r="0.95">
          <Stop offset="0" stopColor="#dfe8ff" stopOpacity={onLight ? 0.3 : 0.3} />
          <Stop offset="1" stopColor="#dfe8ff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zc-sheen)" />
      <Rect width={width} height={height} fill="url(#zc-glow)" />
      {/* Orbites, centrées sur le coin du bas. */}
      <Circle cx={width} cy={height} r={reach * 0.8} fill="none" stroke={ink} strokeOpacity={0.12} strokeWidth={1.2} />
      <Circle cx={width} cy={height} r={reach * 1.1} fill="none" stroke={ink} strokeOpacity={0.08} strokeWidth={1.2} />
      {stars.map((star, i) => (
        <Circle key={i} cx={star.x} cy={star.y} r={star.r} fill={ink} fillOpacity={star.alpha} />
      ))}
      {/* Deux étoiles brillantes, loin du nom en haut à gauche et du score au centre. */}
      <Path
        d={sparklePath(width * (0.72 + noise(seed + 5) * 0.18), height * (0.1 + noise(seed + 9) * 0.12), 6)}
        fill={ink}
        fillOpacity={0.7}
      />
      <Path
        d={sparklePath(width * (0.1 + noise(seed + 22) * 0.18), height * (0.8 + noise(seed + 31) * 0.1), 8)}
        fill={ink}
        fillOpacity={0.7}
      />

    </Svg>
  );
});

const LagonSkin = memo(function LagonSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#06323f' : '#ffffff';
  const bubbles = useMemo(
    () =>
      Array.from({ length: clamp(Math.round(width / 55), 3, 7) }, (_, i) => ({
        x: noise(seed + i * 5) * width,
        y: height * (0.35 + noise(seed + i * 5 + 1) * 0.6),
        r: 2 + noise(seed + i * 5 + 2) * 3.5,
      })),
    [width, height, seed],
  );
  const wave = (level: number, alpha: number) => {
    const step = width / 4;
    return (
      <Path
        key={level}
        d={`M0 ${height * level}q${step / 2} -7 ${step} 0t${step} 0t${step} 0t${step} 0`}
        fill="none"
        stroke={ink}
        strokeOpacity={alpha}
        strokeWidth={1.6}
      />
    );
  };
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zl-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#e8fffa" stopOpacity={onLight ? 0.22 : 0.2} />
          <Stop offset="0.5" stopColor="#e8fffa" stopOpacity={0} />
          <Stop offset="1" stopColor="#031c27" stopOpacity={onLight ? 0.18 : 0.3} />
        </LinearGradient>
        <LinearGradient id="zl-ray" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.22 : 0.16} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zl-sheen)" />
      {[0.04, 0.34, 0.62].map((at, i) => (
        <Path
          key={at}
          d={`M${width * at} 0L${width * (at + 0.12)} 0L${width * (at + 0.4 + i * 0.05)} ${height * 0.78}L${width * (at + 0.18)} ${height * 0.78}Z`}
          fill="url(#zl-ray)"
        />
      ))}
      {wave(0.74, 0.2)}
      {wave(0.82, 0.14)}
      {wave(0.9, 0.09)}
      {bubbles.map((bubble, i) => (
        <Circle key={i} cx={bubble.x} cy={bubble.y} r={bubble.r} fill="none" stroke={ink} strokeOpacity={0.4} strokeWidth={1.1} />
      ))}
    </Svg>
  );
});

const SKINS: Partial<Record<ThemeId, ComponentType<SkinProps>>> = {
  cosmos: CosmosSkin,
  lagon: LagonSkin,
};

export function ZoneSkin({ width, height, teamId, onLight }: { width: number; height: number; teamId: string; onLight: boolean }) {
  const { themeId } = useAppData();
  const { backdrop } = usePrefs();
  const Skin = SKINS[themeId];
  if (!Skin || !backdrop || width <= 0 || height <= 0) return null;
  return <Skin width={width} height={height} seed={seedOf(teamId)} onLight={onLight} />;
}
