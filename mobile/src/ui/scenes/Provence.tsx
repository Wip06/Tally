/** Provence : une partie de boules à l'ombre des platanes, la lavande au bout du terrain. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { noise, speckles } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;

/** Feuille de platane : cinq lobes pointus, dans un carré de 100 centré sur la base de la tige. */
const LEAF =
  'M0 0C-6 -3 -16 -6 -26 -8C-36 -12 -46 -16 -54 -20C-46 -28 -40 -32 -38 -38C-48 -48 -56 -58 -58 -66C-44 -62 -32 -60 -24 -60C-20 -72 -12 -84 0 -94C12 -84 20 -72 24 -60C32 -60 44 -62 58 -66C56 -58 48 -48 38 -38C40 -32 46 -28 54 -20C46 -16 36 -12 26 -8C16 -6 6 -3 0 0Z';
const VEINS = 'M0 0V-82M0 -10L-44 -56M0 -10L44 -56M0 -6L-44 -20M0 -6L44 -20';

function Leaf({ x, y, size, rotate, color }: { x: number; y: number; size: number; rotate: number; color: string }) {
  const at = `translate(${x} ${y}) rotate(${rotate}) scale(${size / 100})`;
  return (
    <G transform={at}>
      <Path d={LEAF} fill={color} fillOpacity={0.55} />
      <Path d={VEINS} stroke="#fff6d8" strokeOpacity={0.3} strokeWidth={2.5} fill="none" />
    </G>
  );
}

function Butterfly() {
  return (
    <Svg width={26} height={20}>
      <Path d="M13 10C8 0 0 1 2 7C3 11 8 11 13 10Z" fill="#8f7ac0" />
      <Path d="M13 10C8 14 3 19 6 19C9 19 12 15 13 10Z" fill="#a993d6" />
      <Ellipse cx={13} cy={10} rx={1.2} ry={5} fill="#3d2f25" />
    </Svg>
  );
}

export function ProvenceScene({ width, height }: SceneProps) {
  const field = height * 0.84;
  const scene = useMemo(() => {
    // Les rangs de lavande filent vers un point au loin, au centre, et s'élargissent en approchant.
    const rows = Array.from({ length: 9 }, (_, r) => {
      const bottom = width * (-0.3 + r * 0.2);
      return { bottom, top: width * 0.5 + (bottom - width * 0.5) * 0.25 };
    });
    // Les épis, en points clairs et foncés le long des rangs.
    const flowers = rows.flatMap((row, r) =>
      Array.from({ length: 16 }, (_, i) => {
        const t = (i + noise(r * 16 + i) * 0.8) / 16;
        const half = 6 + t * 38;
        return {
          x: row.top + (row.bottom - row.top) * t + (noise(r * 16 + i + 500) - 0.5) * half * 1.4,
          y: field + (height - field) * t,
          r: 1 + t * 2.6,
          light: noise(r * 16 + i + 900) > 0.45,
          group: i % 3,
        };
      }),
    );
    return {
      gravel: speckles({ width, height }, 29, 1 / 1500, 80, 260),
      rows,
      flowers,
      shade: Array.from({ length: 7 }, (_, i) => ({
        x: width * noise(i + 7),
        y: height * (0.1 + noise(i + 17) * 0.65),
        r: width * (0.16 + noise(i + 27) * 0.14),
      })),
    };
  }, [width, height, field]);

  return (
    <View style={fill} pointerEvents="none">
      {/* La terre battue et ses graviers. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="pv-ground" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fcf4e2" />
            <Stop offset="0.6" stopColor="#f6e8c8" />
            <Stop offset="1" stopColor="#efdbb2" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#pv-ground)" />
        {scene.gravel.map((dot, i) => (
          <Circle key={i} cx={dot.x} cy={dot.y} r={0.6 + dot.r * 1.1} fill={i % 3 ? '#b9a27a' : '#ffffff'} fillOpacity={0.12 + dot.alpha * 0.14} />
        ))}
      </Svg>

      {/* Le soleil, en haut à droite. */}
      <Motion style={fill} opacity={[0.8, 1]} duration={6000}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="pv-sun" cx={width * 0.92} cy={height * 0.02} r={width * 0.95} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffe9a8" stopOpacity={0.8} />
              <Stop offset="0.4" stopColor="#ffd27a" stopOpacity={0.22} />
              <Stop offset="1" stopColor="#ffd27a" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#pv-sun)" />
        </Svg>
      </Motion>

      {/* L'ombre des platanes : des taches qui bougent avec le vent. */}
      <Motion style={fill} x={[-10, 12]} y={[-5, 6]} duration={9000}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="pv-shade" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#6d5a2e" stopOpacity={0.1} />
              <Stop offset="0.65" stopColor="#6d5a2e" stopOpacity={0.05} />
              <Stop offset="1" stopColor="#6d5a2e" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {scene.shade.map((spot, i) => (
            <Ellipse key={i} cx={spot.x} cy={spot.y} rx={spot.r} ry={spot.r * 0.7} fill="url(#pv-shade)" />
          ))}
        </Svg>
      </Motion>

      {/* La lavande au bout du terrain : la terre, les rangs, et les épis qui ondulent à peine. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="pv-earth" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#c9b98a" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#a8935f" stopOpacity={0.6} />
          </LinearGradient>
          <LinearGradient id="pv-row" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#b9aade" stopOpacity={0.8} />
            <Stop offset="1" stopColor="#8b74c0" stopOpacity={0.95} />
          </LinearGradient>
        </Defs>
        <Rect y={field} width={width} height={height - field} fill="url(#pv-earth)" />
        {scene.rows.map((row, i) => (
          <G key={i}>
            <Path d={`M${row.top - 6} ${field}L${row.top + 6} ${field}L${row.bottom + 44} ${height}L${row.bottom - 44} ${height}Z`} fill="url(#pv-row)" />
            <Path d={`M${row.top - 2} ${field}L${row.top + 2} ${field}L${row.bottom + 14} ${height}L${row.bottom - 14} ${height}Z`} fill="#d2c6f0" fillOpacity={0.45} />
          </G>
        ))}
      </Svg>
      {[0, 1, 2].map(group => (
        <Motion key={group} style={fill} x={[-1, 1]} duration={2600 + group * 500} delay={group * 300}>
          <Svg width={width} height={height}>
            {scene.flowers
              .filter(flower => flower.group === group)
              .map((flower, i) => (
                <Circle key={i} cx={flower.x} cy={flower.y} r={flower.r} fill={flower.light ? '#e3daf7' : '#6f57a6'} fillOpacity={0.75} />
              ))}
          </Svg>
        </Motion>
      ))}

      {/* Une partie en cours : le cochonnet et trois boules. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <RadialGradient id="pv-steel" cx="0.35" cy="0.3" r="0.75">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="0.35" stopColor="#c4c9cf" />
            <Stop offset="1" stopColor="#5f6670" />
          </RadialGradient>
        </Defs>
        {[
          [0.3, 0.79, 13],
          [0.42, 0.77, 13],
          [0.2, 0.75, 12],
        ].map(([x, y, r]) => (
          <G key={x}>
            <Ellipse cx={width * x + 4} cy={height * y + r * 0.8} rx={r} ry={r * 0.45} fill="#6d5a2e" fillOpacity={0.25} />
            <Circle cx={width * x} cy={height * y} r={r} fill="url(#pv-steel)" />
            <Path d={`M${width * x - r * 0.8} ${height * y - r * 0.2}Q${width * x} ${height * y + r * 0.4} ${width * x + r * 0.8} ${height * y - r * 0.2}`} stroke="#4a5058" strokeOpacity={0.4} strokeWidth={1} fill="none" />
          </G>
        ))}
        <Circle cx={width * 0.36} cy={height * 0.735} r={4.5} fill="#e0a03a" />
      </Svg>

      {/* Un papillon qui passe. */}
      <Motion
        style={{ position: 'absolute', left: 0, top: height * 0.46 }}
        x={[-30, width * 0.25, width * 0.5, width * 0.75, width + 30]}
        y={[0, -40, 10, -30, -60]}
        mode="restart"
        duration={16000}
        pause={7000}
        delay={2000}
        linear
      >
        <Motion scaleX={[1, 0.25]} duration={170}>
          <Butterfly />
        </Motion>
      </Motion>

      {/* Les feuilles du platane, en haut à gauche, qui bougent au vent. */}
      <Motion
        style={{ position: 'absolute', left: 0, top: 0, width: width * 0.5, height: height * 0.2, transformOrigin: '0% 0%' }}
        rotate={[-2.5, 2]}
        duration={5200}
      >
        <Svg width={width * 0.5} height={height * 0.2}>
          <Path d={`M-10 ${height * 0.01}Q${width * 0.16} ${height * 0.02} ${width * 0.3} ${height * 0.045}`} stroke="#8a7a52" strokeOpacity={0.35} strokeWidth={2.5} fill="none" />
          <Leaf x={width * 0.03} y={height * 0.015} size={58} rotate={165} color="#8f9c4e" />
          <Leaf x={width * 0.14} y={height * 0.025} size={46} rotate={205} color="#a2ad5e" />
          <Leaf x={width * 0.25} y={height * 0.04} size={38} rotate={178} color="#98a457" />
        </Svg>
      </Motion>
    </View>
  );
}

/** Zone d'équipe : l'ombre du feuillage et une feuille de platane dans un coin. */
export const ProvenceSkin = memo(function ProvenceSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#24190f' : '#fff6d8';
  const spots = useMemo(
    () =>
      Array.from({ length: 4 }, (_, i) => ({
        x: noise(seed + i * 7) * width,
        y: noise(seed + i * 7 + 3) * height,
        r: Math.max(width, height) * (0.22 + noise(seed + i * 7 + 5) * 0.18),
      })),
    [width, height, seed],
  );
  const size = Math.min(width, height) * 0.6;
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zp-sheen" x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor="#fff6d8" stopOpacity={onLight ? 0.3 : 0.22} />
          <Stop offset="0.5" stopColor="#fff6d8" stopOpacity={0} />
          <Stop offset="1" stopColor="#3d2f25" stopOpacity={onLight ? 0.14 : 0.26} />
        </LinearGradient>
        <RadialGradient id="zp-shade" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#24190f" stopOpacity={0.09} />
          <Stop offset="1" stopColor="#24190f" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zp-sheen)" />
      {spots.map((spot, i) => (
        <Ellipse key={i} cx={spot.x} cy={spot.y} rx={spot.r} ry={spot.r * 0.7} fill="url(#zp-shade)" />
      ))}
      {/* En bas à droite, à moitié hors de la zone. */}
      <G opacity={0.13}>
        <Path d={LEAF} transform={`translate(${width - size * 0.1} ${height + size * 0.12}) rotate(-35) scale(${size / 100})`} fill={ink} />
      </G>
    </Svg>
  );
});
