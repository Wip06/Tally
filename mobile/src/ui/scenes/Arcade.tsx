/** Arcade : un soleil néon qui se couche derrière des montagnes, et une grille qui défile vers nous. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { noise } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;
const PINK = '#ff4fae';
const CYAN = '#3de0ff';

/**
 * Lignes de la grille au sol. Leurs écarts suivent une suite géométrique de raison `RATIO` :
 * agrandir la grille de 1 / RATIO autour de l'horizon envoie chaque ligne à la place de la suivante,
 * si bien que l'animation peut repartir du début sans qu'on voie de saut.
 */
const RATIO = 0.7;

function floorGrid(width: number, depth: number) {
  const across: string[] = [];
  for (let d = depth; d > 0.8; d *= RATIO) across.push(`M0 ${d.toFixed(1)}H${width}`);
  const spread = width * 0.16;
  const along = Array.from({ length: 15 }, (_, i) => `M${width / 2} 0L${width / 2 + (i - 7) * spread} ${depth}`);
  return across.join('') + along.join('');
}

/** Lignes de balayage d'un vieil écran. */
const scanlines = (width: number, height: number) =>
  Array.from({ length: Math.ceil(height / 4) }, (_, i) => `M0 ${i * 4 + 1}H${width}`).join('');

export function ArcadeScene({ width, height }: SceneProps) {
  const horizon = height * 0.6;
  const depth = height - horizon;
  const sunR = Math.min(width * 0.3, 130);
  const sunY = horizon - sunR * 0.85;
  const scene = useMemo(
    () => ({
      grid: floorGrid(width, depth),
      scan: scanlines(width, height),
      stars: [0, 1].map(group =>
        Array.from({ length: 26 }, (_, i) => ({
          x: noise(i + group * 50 + 7) * width,
          y: noise(i + group * 50 + 19) * horizon * 0.8,
          r: 0.6 + noise(i + group * 50 + 31) * 1.1,
          color: noise(i + group * 50 + 43) > 0.75 ? CYAN : '#ffffff',
        })),
      ),
      // Le soleil est coupé de bandes de plus en plus larges vers le bas : on garde ce qui est entre elles.
      stripes: (() => {
        const out: [number, number][] = [];
        let top = sunY - sunR;
        [0.05, 0.25, 0.45, 0.65].forEach((at, i) => {
          const gap = sunY + at * sunR;
          out.push([top, gap - top]);
          top = gap + sunR * (0.035 + i * 0.03);
        });
        out.push([top, horizon - top]);
        return out;
      })(),
    }),
    [width, height, depth, horizon, sunR, sunY],
  );

  const ridge = (points: number[][], base: number) =>
    `M0 ${base}${points.map(([x, y]) => `L${x * width} ${horizon - y * height}`).join('')}L${width} ${base}Z`;
  const back = ridge([[0, 0.1], [0.08, 0.16], [0.18, 0.09], [0.27, 0.19], [0.36, 0.06], [0.44, 0.02], [0.56, 0.02], [0.63, 0.08], [0.72, 0.17], [0.82, 0.1], [0.91, 0.15], [1, 0.08]], horizon);
  const front = ridge([[0, 0.06], [0.1, 0.11], [0.2, 0.04], [0.28, 0.0], [0.72, 0.0], [0.8, 0.05], [0.9, 0.12], [1, 0.05]], horizon);

  return (
    <View style={fill} pointerEvents="none">
      {/* Ciel violet, plus chaud vers l'horizon. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="ac-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0b0720" />
            <Stop offset={0.42} stopColor="#1d0f45" />
            <Stop offset={0.6} stopColor="#4a1660" />
            <Stop offset={0.601} stopColor="#0c0620" />
            <Stop offset="1" stopColor="#150a35" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#ac-sky)" />
      </Svg>

      {/* Étoiles, en deux groupes qui clignotent à contretemps. */}
      {scene.stars.map((stars, group) => (
        <Motion key={group} style={fill} opacity={group ? [1, 0.25] : [0.25, 1]} duration={group ? 2600 : 3300}>
          <Svg width={width} height={height}>
            {stars.map((star, i) => (
              <Circle key={i} cx={star.x} cy={star.y} r={star.r} fill={star.color} fillOpacity={0.85} />
            ))}
          </Svg>
        </Motion>
      ))}

      {/* Le halo du soleil, qui pulse. */}
      <Motion style={fill} opacity={[0.65, 1]} scale={[0.96, 1.04]} duration={3800}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="ac-halo" cx={width / 2} cy={sunY} r={sunR * 2.3} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={PINK} stopOpacity={0.45} />
              <Stop offset="0.45" stopColor="#b02bd6" stopOpacity={0.16} />
              <Stop offset="1" stopColor="#b02bd6" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={horizon} fill="url(#ac-halo)" />
        </Svg>
      </Motion>

      {/* Le soleil, rayé, et les montagnes devant. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="ac-sun" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffe14d" />
            <Stop offset="0.5" stopColor="#ff8a3d" />
            <Stop offset="1" stopColor={PINK} />
          </LinearGradient>
          <ClipPath id="ac-cut">
            {scene.stripes.map(([top, h]) => (
              <Rect key={top} x={width / 2 - sunR} y={top} width={sunR * 2} height={h} />
            ))}
          </ClipPath>
        </Defs>
        <G clipPath="url(#ac-cut)">
          <Circle cx={width / 2} cy={sunY} r={sunR} fill="url(#ac-sun)" />
        </G>
        <Path d={back} fill="#1a0b3a" stroke={PINK} strokeOpacity={0.55} strokeWidth={1.5} strokeLinejoin="round" />
        <Path d={front} fill="#0f0726" stroke={CYAN} strokeOpacity={0.75} strokeWidth={1.8} strokeLinejoin="round" />
      </Svg>

      {/* La grille, qui défile vers nous sans fin. */}
      <View style={{ position: 'absolute', left: 0, top: horizon, width, height: depth, overflow: 'hidden' }}>
        <Motion
          style={{ position: 'absolute', left: 0, top: 0, width, height: depth, transformOrigin: '50% 0%' }}
          scale={[1, 1 / RATIO]}
          mode="restart"
          linear
          duration={1500}
        >
          <Svg width={width} height={depth}>
            <Path d={scene.grid} stroke={PINK} strokeOpacity={0.22} strokeWidth={4} fill="none" />
            <Path d={scene.grid} stroke={PINK} strokeOpacity={0.85} strokeWidth={1.2} fill="none" />
          </Svg>
        </Motion>
        {/* Au loin, la grille se fond dans la brume de l'horizon. */}
        <Svg width={width} height={depth} style={fill}>
          <Defs>
            <LinearGradient id="ac-haze" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#3a1158" stopOpacity={1} />
              <Stop offset="0.3" stopColor="#0c0620" stopOpacity={0.4} />
              <Stop offset="1" stopColor="#0c0620" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={depth} fill="url(#ac-haze)" />
        </Svg>
      </View>

      {/* La ligne d'horizon, au néon. */}
      <Motion style={{ position: 'absolute', left: 0, top: horizon - 3, width, height: 6 }} opacity={[0.6, 1]} duration={1700}>
        <Svg width={width} height={6}>
          <Rect y={1} width={width} height={4} fill={PINK} fillOpacity={0.35} />
          <Rect y={2.4} width={width} height={1.2} fill="#ffd1ec" />
        </Svg>
      </Motion>

      {/* En bas, la grille s'efface derrière les boutons et le texte d'aide. */}
      <Svg width={width} height={height * 0.3} style={{ position: 'absolute', left: 0, top: height * 0.7 }}>
        <Defs>
          <LinearGradient id="ac-floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0c0620" stopOpacity={0} />
            <Stop offset="0.55" stopColor="#0c0620" stopOpacity={0.6} />
            <Stop offset="1" stopColor="#0c0620" stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height * 0.3} fill="url(#ac-floor)" />
      </Svg>

      {/* Lignes de balayage sur tout l'écran. */}
      <Svg width={width} height={height} style={fill}>
        <Path d={scene.scan} stroke="#000000" strokeOpacity={0.16} strokeWidth={1.4} />
      </Svg>
    </View>
  );
}

/** Zone d'équipe : un néon au bord, une grille qui fuit vers le bas et des lignes de balayage. */
export const ArcadeSkin = memo(function ArcadeSkin({ width, height, onLight }: SkinProps) {
  const ink = onLight ? '#120c26' : '#ffffff';
  const paths = useMemo(() => {
    const top = height * 0.68;
    const depth = height - top;
    const across: string[] = [];
    for (let d = depth; d > 3; d *= 0.62) across.push(`M0 ${(top + d).toFixed(1)}H${width}`);
    const along = Array.from({ length: 11 }, (_, i) => `M${width / 2 + (i - 5) * width * 0.06} ${top}L${width / 2 + (i - 5) * width * 0.3} ${height}`);
    return { grid: across.join('') + along.join(''), scan: scanlines(width, height), top };
  }, [width, height]);
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="za-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.26 : 0.2} />
          <Stop offset="0.4" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#0d0920" stopOpacity={onLight ? 0.25 : 0.4} />
        </LinearGradient>
        <LinearGradient id="za-fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={ink} stopOpacity={0} />
          <Stop offset="1" stopColor={ink} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#za-sheen)" />
      {height > 160 && <Path d={paths.grid} stroke="url(#za-fade)" strokeOpacity={0.3} strokeWidth={1.3} fill="none" />}
      <Path d={paths.scan} stroke="#000000" strokeOpacity={0.08} strokeWidth={1.4} />
      {/* Un tube néon le long du bord. */}
      <Rect x={5} y={5} width={width - 10} height={height - 10} rx={19} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={6} />
      <Rect x={5} y={5} width={width - 10} height={height - 10} rx={19} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.5} />
    </Svg>
  );
});
