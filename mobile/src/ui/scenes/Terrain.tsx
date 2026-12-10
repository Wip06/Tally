/** Terrain : un court de tennis en plein jour, vu d'en haut, où une balle fait l'échange. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { speckles } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;
const BALL = 20;

/**
 * L'échange, en fractions de l'écran : chaque coup va d'un point à un autre en `steps` images clés,
 * avec la hauteur de la balle au départ, au sommet et à l'arrivée (en pixels).
 */
const RALLY = [
  { from: [0.3, 0.84], to: [0.62, 0.32], heights: [14, 36, 0], steps: 8 },
  { from: [0.62, 0.32], to: [0.67, 0.2], heights: [0, 16, 14], steps: 4 },
  { from: [0.67, 0.2], to: [0.36, 0.7], heights: [14, 36, 0], steps: 8 },
  { from: [0.36, 0.7], to: [0.3, 0.84], heights: [0, 16, 14], steps: 4 },
] as const;

function rallyKeys(width: number, height: number) {
  const ground: [number, number][] = [];
  const lift: number[] = [];
  for (const shot of RALLY) {
    const [h0, apex, h1] = shot.heights;
    for (let i = 0; i < shot.steps; i++) {
      const t = i / shot.steps;
      ground.push([
        (shot.from[0] + (shot.to[0] - shot.from[0]) * t) * width,
        (shot.from[1] + (shot.to[1] - shot.from[1]) * t) * height,
      ]);
      // Une parabole qui passe par les trois hauteurs.
      lift.push(h0 * (1 - t) * (1 - 2 * t) + apex * 4 * t * (1 - t) + h1 * t * (2 * t - 1));
    }
  }
  ground.push(ground[0]);
  lift.push(lift[0]);
  return {
    x: ground.map(([x]) => x - BALL / 2),
    y: ground.map(([, y]) => y - BALL / 2),
    scale: lift.map(h => 1 + h / 45),
    // Le soleil est en haut à gauche : plus la balle est haute, plus son ombre s'écarte vers le bas à droite.
    shadowX: ground.map(([x], i) => x - BALL / 2 + lift[i] * 0.55),
    shadowY: ground.map(([, y], i) => y - BALL / 2 + lift[i] * 0.75),
    shadowOpacity: lift.map(h => 0.32 - h * 0.005),
  };
}

function Court({ width, height }: { width: number; height: number }) {
  const x0 = width * 0.08;
  const x1 = width * 0.92;
  const y0 = height * 0.07;
  const y1 = height * 0.93;
  const inset = (x1 - x0) * 0.125;
  const net = (y0 + y1) / 2;
  const service = ((y1 - y0) / 2) * 0.54;
  const lines = [
    `M${x0} ${y0}H${x1}V${y1}H${x0}Z`,
    `M${x0 + inset} ${y0}V${y1}M${x1 - inset} ${y0}V${y1}`,
    `M${x0 + inset} ${net - service}H${x1 - inset}M${x0 + inset} ${net + service}H${x1 - inset}`,
    `M${width / 2} ${net - service}V${net + service}`,
    `M${width / 2} ${y0}v9M${width / 2} ${y1}v-9`,
  ].join('');
  return (
    <G>
      <Rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="#c3d5ee" />
      <Path d={lines} stroke="#ffffff" strokeWidth={3.5} fill="none" strokeLinejoin="round" />
      {/* Le filet et son ombre, portée vers le bas. */}
      <Line x1={x0 - 10} y1={net + 6} x2={x1 + 10} y2={net + 6} stroke="#33476a" strokeOpacity={0.16} strokeWidth={7} />
      <Line x1={x0 - 10} y1={net} x2={x1 + 10} y2={net} stroke="#33476a" strokeOpacity={0.4} strokeWidth={6} strokeDasharray="1.5 2.5" />
      <Line x1={x0 - 10} y1={net - 2.5} x2={x1 + 10} y2={net - 2.5} stroke="#ffffff" strokeWidth={2.5} />
      <Circle cx={x0 - 10} cy={net} r={4} fill="#5a6a82" />
      <Circle cx={x1 + 10} cy={net} r={4} fill="#5a6a82" />
    </G>
  );
}

function Ball() {
  const c = BALL / 2;
  return (
    <Svg width={BALL} height={BALL}>
      <Circle cx={c} cy={c} r={7} fill="#d4ec1e" />
      <Path d={`M${c - 6} ${c - 3}C${c - 2} ${c - 1} ${c - 2} ${c + 3} ${c - 4} ${c + 5}M${c + 6} ${c + 3}C${c + 2} ${c + 1} ${c + 2} ${c - 3} ${c + 4} ${c - 5}`} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={1.2} fill="none" />
      <Circle cx={c - 2.5} cy={c - 2.5} r={2} fill="#ffffff" fillOpacity={0.55} />
    </Svg>
  );
}

export function TerrainScene({ width, height }: SceneProps) {
  const scene = useMemo(
    () => ({
      texture: speckles({ width, height }, 17, 1 / 1100, 120, 340),
      rally: rallyKeys(width, height),
    }),
    [width, height],
  );
  const { rally } = scene;

  return (
    <View style={fill} pointerEvents="none">
      {/* Le sol, le court et le grain du revêtement. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="tr-ground" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#e4ecf6" />
            <Stop offset="1" stopColor="#d5e1ef" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#tr-ground)" />
        <Court width={width} height={height} />
        {scene.texture.map((dot, i) => (
          <Circle key={i} cx={dot.x} cy={dot.y} r={0.5 + dot.r * 0.8} fill={i % 2 ? '#ffffff' : '#33476a'} fillOpacity={0.08 + dot.alpha * 0.1} />
        ))}
      </Svg>

      {/* L'ombre de la balle, puis la balle. */}
      <Motion style={{ position: 'absolute', left: 0, top: 0 }} x={rally.shadowX} y={rally.shadowY} opacity={rally.shadowOpacity} mode="restart" linear duration={5600}>
        <Svg width={BALL} height={BALL}>
          <Ellipse cx={BALL / 2} cy={BALL / 2} rx={7} ry={6} fill="#1b2a41" />
        </Svg>
      </Motion>
      <Motion style={{ position: 'absolute', left: 0, top: 0 }} x={rally.x} y={rally.y} scale={rally.scale} mode="restart" linear duration={5600}>
        <Ball />
      </Motion>

      {/* Des nuages passent devant le soleil : leur ombre glisse sur le court. */}
      {[
        { top: 0.12, size: 0.9, duration: 46000, delay: 0 },
        { top: 0.55, size: 0.7, duration: 60000, delay: 21000 },
      ].map((cloud, i) => {
        const w = width * cloud.size;
        const h = w * 0.55;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: 0, top: height * cloud.top, width: w, height: h }}
            x={[-w, width]}
            opacity={[0, 1, 1, 0]}
            mode="restart"
            linear
            duration={cloud.duration}
            delay={cloud.delay}
          >
            <Svg width={w} height={h}>
              <Defs>
                <RadialGradient id={`tr-cloud-${i}`} cx="0.5" cy="0.5" r="0.5">
                  <Stop offset="0" stopColor="#1b2a41" stopOpacity={0.09} />
                  <Stop offset="0.6" stopColor="#1b2a41" stopOpacity={0.05} />
                  <Stop offset="1" stopColor="#1b2a41" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Ellipse cx={w * 0.38} cy={h * 0.52} rx={w * 0.38} ry={h * 0.42} fill={`url(#tr-cloud-${i})`} />
              <Ellipse cx={w * 0.64} cy={h * 0.45} rx={w * 0.34} ry={h * 0.4} fill={`url(#tr-cloud-${i})`} />
            </Svg>
          </Motion>
        );
      })}

      {/* Plein soleil, depuis le coin en haut à gauche. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <RadialGradient id="tr-sun" cx="0" cy="0" r="1">
            <Stop offset="0" stopColor="#fffdf0" stopOpacity={0.6} />
            <Stop offset="0.5" stopColor="#fffdf0" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#fffdf0" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#tr-sun)" />
      </Svg>
    </View>
  );
}

/** Zone d'équipe : un coin de court tracé au sol, et le soleil qui l'éclaire de biais. */
export const TerrainSkin = memo(function TerrainSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#0b1526' : '#ffffff';
  const grain = useMemo(() => speckles({ width, height }, seed, 1 / 900, 30, 200), [width, height, seed]);
  const inset = 10;
  const side = Math.min(width * 0.12, 40);
  // La ligne de service n'a de place que dans une zone assez haute.
  const service = height > 220 ? height * 0.74 : null;
  const lines = [
    `M${inset} ${inset}H${width - inset}V${height - inset}H${inset}Z`,
    `M${inset + side} ${inset}V${height - inset}M${width - inset - side} ${inset}V${height - inset}`,
    service ? `M${inset + side} ${service}H${width - inset - side}M${width / 2} ${service}V${height - inset}` : '',
  ].join('');
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zt-sun" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.3 : 0.22} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#0b1526" stopOpacity={onLight ? 0.12 : 0.22} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zt-sun)" />
      {grain.map((dot, i) => (
        <Circle key={i} cx={dot.x} cy={dot.y} r={0.5 + dot.r * 0.6} fill={i % 2 ? '#ffffff' : '#0b1526'} fillOpacity={0.05 + dot.alpha * 0.07} />
      ))}
      <Path d={lines} stroke={ink} strokeOpacity={0.18} strokeWidth={2.4} fill="none" strokeLinejoin="round" />
    </Svg>
  );
});
