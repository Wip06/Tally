/**
 * Décor derrière chaque écran. Les thèmes gratuits ont un motif discret ; les thèmes premium
 * ont une matière vivante (`MaterialView`) ou une scène animée, dans `scenes/`.
 */
import { useIsFocused } from 'expo-router';
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';

import { PALETTES, type Palette } from '../core/palettes';
import type { ThemeId } from '../core/shared';
import { useAppData } from '../state/appData';
import { usePrefs } from '../state/prefs';
import { MaterialView } from './MaterialView';
import { THEME_SCENES } from './scenes';
import { SceneMotion } from './scenes/motion';
import { scatter, type Size } from './scenes/random';
import { useActiveMaterial } from './theme';

const steps = (length: number, gap: number) => Array.from({ length: Math.ceil(length / gap) }, (_, i) => (i + 1) * gap);

function Glow({ id, cx, cy, r, color, opacity }: { id: string; cx: number; cy: number; r: number; color: string; opacity: number }) {
  return (
    <>
      <Defs>
        <RadialGradient id={id}>
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </>
  );
}

type Motif = (size: Size, p: Palette) => ReactNode;

/** Motifs fixes des thèmes gratuits. */
const MOTIFS: Partial<Record<ThemeId, Motif>> = {
  // Deux halos pastel.
  frappe: ({ width, height }, p) => (
    <>
      <Glow id="a" cx={width} cy={0} r={width * 0.8} color={p.primary} opacity={0.22} />
      <Glow id="b" cx={0} cy={height} r={width * 0.8} color={p.art3} opacity={0.18} />
    </>
  ),
  // Papier quadrillé et sa marge.
  carnet: ({ width, height }, p) => (
    <>
      <Path
        d={`${steps(height, 26).map(y => `M0 ${y}H${width}`).join('')}${steps(width, 26).map(x => `M${x} 0V${height}`).join('')}`}
        stroke={p.primary}
        strokeOpacity={0.09}
        strokeWidth={1}
      />
      <Line x1={52} y1={0} x2={52} y2={height} stroke={p.danger} strokeOpacity={0.3} strokeWidth={1.5} />
    </>
  ),
  // Contraste : lisibilité maximale, aucun décor.
  // Paquets de bâtons à la craie, comme on compte les points.
  ardoise: (size, p) =>
    scatter(14, size, 11).map((mark, i) => (
      <Path
        key={i}
        d="M0 0l-2 30M10 1l-1 29M20 0l-2 31M30 1l-1 29M-7 24L37 6"
        transform={`translate(${mark.x} ${mark.y}) rotate(${(mark.angle % 30) - 15})`}
        stroke={p.textStrong}
        strokeOpacity={0.08}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
    )),
};

const Art = memo(function Art({ themeId, width, height }: Size & { themeId: ThemeId }) {
  return (
    <Svg width={width} height={height}>
      {MOTIFS[themeId]?.({ width, height }, PALETTES[themeId])}
    </Svg>
  );
});

export function Backdrop() {
  const { themeId } = useAppData();
  const { backdrop } = usePrefs();
  const material = useActiveMaterial();
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  // Une scène ne bouge que sur l'écran visible, et pas quand les animations réduites sont demandées.
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const moving = focused && !reducedMotion;
  const Scene = THEME_SCENES[themeId]?.Scene;
  if (!backdrop || !(material || Scene || MOTIFS[themeId])) return null;
  return (
    <View
      testID="backdrop"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      {size.width > 0 &&
        (material ? (
          <MaterialView id={material} kind="back" {...size} />
        ) : Scene ? (
          <SceneMotion.Provider value={moving}>
            <Scene palette={PALETTES[themeId]} {...size} />
          </SceneMotion.Provider>
        ) : (
          <Art themeId={themeId} {...size} />
        ))}
    </View>
  );
}
