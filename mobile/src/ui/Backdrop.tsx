/** Décor discret derrière chaque écran, un motif par thème. */
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, RadialGradient, Defs, Rect, Stop } from 'react-native-svg';

import { PALETTES, type Palette } from '../core/palettes';
import type { ThemeId } from '../core/shared';
import { useAppData } from '../state/appData';
import { usePrefs } from '../state/prefs';

interface Size {
  width: number;
  height: number;
}

/** Pseudo-hasard stable : le décor ne doit pas changer d'un affichage à l'autre. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const scatter = (count: number, { width, height }: Size, salt: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: noise(i + salt) * width,
    y: noise(i + salt + 101) * height,
    r: noise(i + salt + 211),
    angle: noise(i + salt + 307) * 360,
  }));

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

const MOTIFS: Record<ThemeId, Motif | null> = {
  // Deux halos pastel.
  frappe: ({ width, height }, p) => (
    <>
      <Glow id="a" cx={width} cy={0} r={width * 0.8} color={p.primary} opacity={0.22} />
      <Glow id="b" cx={0} cy={height} r={width * 0.8} color={p.art3} opacity={0.18} />
    </>
  ),
  // Surpiqûres d'un tapis de cartes.
  feutre: ({ width, height }, p) =>
    [8, 18].map((inset, i) => (
      <Rect
        key={inset}
        x={inset}
        y={inset}
        width={width - inset * 2}
        height={height - inset * 2}
        rx={36 - inset}
        fill="none"
        stroke={p.gold}
        strokeOpacity={0.22}
        strokeWidth={1.5}
        strokeDasharray={i ? undefined : '8 6'}
      />
    )),
  // Lignes d'un court vu de dessus.
  terrain: ({ width, height }, p) => (
    <>
      <Path
        d={`M16 16H${width - 16}V${height - 16}H16ZM16 ${height / 2}H${width - 16}M16 ${height * 0.25}H${width - 16}M16 ${height * 0.75}H${width - 16}M${width / 2} ${height * 0.25}V${height * 0.75}`}
        fill="none"
        stroke={p.primary}
        strokeOpacity={0.12}
        strokeWidth={3}
      />
      <Circle cx={width / 2} cy={height / 2} r={44} fill="none" stroke={p.primary} strokeOpacity={0.12} strokeWidth={3} />
    </>
  ),
  // Soleil couchant et grille qui fuit vers l'horizon.
  arcade: ({ width, height }, p) => {
    const horizon = height * 0.72;
    return (
      <>
        <Glow id="sun" cx={width / 2} cy={horizon} r={width * 0.55} color={p.art3} opacity={0.28} />
        {Array.from({ length: 9 }, (_, i) => {
          const y = horizon + (height - horizon) * (i / 8) ** 1.8;
          return <Line key={`h${i}`} x1={0} y1={y} x2={width} y2={y} stroke={p.primary} strokeOpacity={0.22} strokeWidth={1} />;
        })}
        {Array.from({ length: 13 }, (_, i) => (
          <Line
            key={`v${i}`}
            x1={width / 2 + (i - 6) * width * 0.08}
            y1={horizon}
            x2={width / 2 + (i - 6) * width * 0.32}
            y2={height}
            stroke={p.primary}
            strokeOpacity={0.22}
            strokeWidth={1}
          />
        ))}
      </>
    );
  },
  // Braises qui montent d'un foyer.
  braise: (size, p) => (
    <>
      <Glow id="fire" cx={size.width / 2} cy={size.height} r={size.width * 0.75} color={p.primary} opacity={0.26} />
      {scatter(46, size, 3).map((ember, i) => (
        <Circle
          key={i}
          cx={ember.x}
          cy={size.height - (ember.y / size.height) ** 2 * size.height}
          r={1 + ember.r * 2.2}
          fill={i % 3 ? p.primary : p.gold}
          fillOpacity={0.15 + ember.r * 0.35}
        />
      ))}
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
  // Lisibilité maximale : aucun décor.
  contraste: null,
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
  // Soleil, et une partie de boules en bas.
  provence: ({ width, height }, p) => (
    <>
      <Glow id="sun" cx={width * 0.88} cy={height * 0.06} r={width * 0.6} color={p.gold} opacity={0.3} />
      <Path
        d={Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const x = width * 0.88;
          const y = height * 0.06;
          return `M${x + Math.cos(a) * 46} ${y + Math.sin(a) * 46}L${x + Math.cos(a) * 66} ${y + Math.sin(a) * 66}`;
        }).join('')}
        stroke={p.gold}
        strokeOpacity={0.4}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {[
        [0.16, 0.93, 26],
        [0.33, 0.965, 22],
        [0.8, 0.915, 24],
      ].map(([x, y, r]) => (
        <Circle key={x} cx={width * x} cy={height * y} r={r} fill="none" stroke={p.art3} strokeOpacity={0.3} strokeWidth={3} />
      ))}
      <Circle cx={width * 0.55} cy={height * 0.94} r={8} fill={p.primary} fillOpacity={0.3} />
    </>
  ),
  // Vagues.
  lagon: ({ width, height }, p) =>
    [0.66, 0.74, 0.82, 0.9].map((level, i) => {
      const y = height * level;
      const wave = width / 3;
      const d = `M${-i * 30} ${y}${`q${wave / 4} -18 ${wave / 2} 0t${wave / 2} 0`.repeat(5)}V${height}H${-i * 30}Z`;
      return <Path key={level} d={d} fill={p.primary} fillOpacity={0.07} />;
    }),
  // Pétales de cerisier.
  sakura: (size, p) =>
    scatter(26, size, 23).map((petal, i) => (
      <Ellipse
        key={i}
        cx={petal.x}
        cy={petal.y}
        rx={5 + petal.r * 6}
        ry={3 + petal.r * 3}
        transform={`rotate(${petal.angle} ${petal.x} ${petal.y})`}
        fill={p.primary}
        fillOpacity={0.1 + petal.r * 0.1}
      />
    )),
  // Étoiles et planète à anneau.
  cosmos: (size, p) => (
    <>
      <Glow id="nebula" cx={0} cy={size.height * 0.3} r={size.width * 0.8} color={p.primary} opacity={0.2} />
      {scatter(80, size, 41).map((star, i) => (
        <Circle key={i} cx={star.x} cy={star.y} r={0.5 + star.r * 1.4} fill={p.textStrong} fillOpacity={0.2 + star.r * 0.5} />
      ))}
      <Circle cx={size.width * 0.84} cy={size.height * 0.88} r={30} fill={p.art3} fillOpacity={0.3} />
      <Ellipse
        cx={size.width * 0.84}
        cy={size.height * 0.88}
        rx={52}
        ry={11}
        transform={`rotate(-18 ${size.width * 0.84} ${size.height * 0.88})`}
        fill="none"
        stroke={p.gold}
        strokeOpacity={0.35}
        strokeWidth={3}
      />
    </>
  ),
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
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  if (!backdrop || !MOTIFS[themeId]) return null;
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
      {size.width > 0 && <Art themeId={themeId} {...size} />}
    </View>
  );
}
