/** Lagon : l'eau turquoise vue de dessous, avec ses rayons, ses bulles, ses poissons et ses coraux. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { clamp, noise } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;

/** Reflets : des lignes ondulées dont le motif se répète tous les `period` pixels. */
const WAVE_PERIOD = 120;
function wavyLine(y: number, amplitude: number, width: number): string {
  const count = Math.ceil(width / WAVE_PERIOD) + 1;
  return `M0 ${y}${`q${WAVE_PERIOD / 4} ${-amplitude} ${WAVE_PERIOD / 2} 0t${WAVE_PERIOD / 2} 0`.repeat(count)}`;
}

interface Segment {
  d: string;
  w: number;
  tip: [number, number] | null;
}

/** Un corail ramifié : chaque branche se divise en deux ou trois plus courtes. */
function coral(x: number, y: number, length: number, salt: number): Segment[] {
  const out: Segment[] = [];
  const grow = (x0: number, y0: number, angle: number, len: number, depth: number, seed: number) => {
    const x1 = x0 + Math.sin(angle) * len;
    const y1 = y0 - Math.cos(angle) * len;
    out.push({ d: `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`, w: 2 + depth * 2.1, tip: depth === 1 ? [x1, y1] : null });
    if (depth <= 1) return;
    const n = noise(seed + depth * 7) > 0.5 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * 0.66 + (noise(seed + depth * 13 + i) - 0.5) * 0.3;
      grow(x1, y1, angle + spread, len * 0.7, depth - 1, seed + i * 31 + depth);
    }
  };
  grow(x, y, 0, length, 4, salt);
  return out;
}

function Fish({ color, tail, scale = 1, x = 0, y = 0 }: { color: string; tail: string; scale?: number; x?: number; y?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Path d="M10 10L-4 0L-4 20Z" fill={tail} fillOpacity={0.8} />
      <Ellipse cx={24} cy={10} rx={17} ry={9} fill={color} fillOpacity={0.85} />
      <Rect x={20} y={2} width={5} height={16} rx={2.5} fill="#ffffff" fillOpacity={0.3} />
      <Circle cx={34} cy={8} r={1.7} fill="#06202b" />
    </G>
  );
}

function School({ main, tail, flip }: { main: string; tail: string; flip?: boolean }) {
  return (
    <View style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Svg width={130} height={56}>
        <Fish color={main} tail={tail} x={60} y={16} />
        <Fish color={main} tail={tail} x={26} y={32} scale={0.78} />
        <Fish color={main} tail={tail} x={34} y={0} scale={0.68} />
      </Svg>
    </View>
  );
}

export function LagonScene({ width, height }: SceneProps) {
  const scene = useMemo(() => {
    const bubbles = Array.from({ length: 11 }, (_, i) => ({
      x: noise(i + 5) * width,
      r: 2.5 + noise(i + 17) * 5.5,
      travel: height * (0.55 + noise(i + 29) * 0.4),
      drift: (noise(i + 43) - 0.5) * 28,
      duration: 9000 + noise(i + 59) * 8000,
      delay: noise(i + 71) * 9000,
    }));
    const floor = height * 0.8;
    return {
      bubbles,
      floor,
      leftCoral: coral(width * 0.11, floor + height * 0.045, height * 0.058, 4),
      rightCoral: coral(width * 0.87, floor + height * 0.05, height * 0.046, 9),
      smallCoral: coral(width * 0.3, floor + height * 0.06, height * 0.03, 15),
      weeds: [0.2, 0.25, 0.7, 0.76, 0.81].map((at, i) => ({
        x: width * at,
        h: height * (0.055 + noise(i + 23) * 0.04),
        duration: 3400 + noise(i + 88) * 2400,
        delay: noise(i + 99) * 2000,
      })),
    };
  }, [width, height]);

  const reflections = (offset: number, alpha: number) => (
    <Svg width={width + WAVE_PERIOD * 2} height={height * 0.5}>
      {[0.06, 0.13, 0.21, 0.3, 0.4].map((level, i) => (
        <G key={level}>
          <Path d={wavyLine(height * level + offset, 9 + i * 1.5, width + WAVE_PERIOD * 2)} fill="none" stroke="#c9fff3" strokeOpacity={alpha * 0.45} strokeWidth={5} />
          <Path d={wavyLine(height * level + offset, 9 + i * 1.5, width + WAVE_PERIOD * 2)} fill="none" stroke="#e8fffa" strokeOpacity={alpha} strokeWidth={1.4} />
        </G>
      ))}
    </Svg>
  );

  return (
    <View style={fill} pointerEvents="none">
      {/* L'eau : claire en surface, profonde en bas. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="lg-water" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0c7f8f" />
            <Stop offset="0.3" stopColor="#095f73" />
            <Stop offset="0.68" stopColor="#073f51" />
            <Stop offset="1" stopColor="#031c27" />
          </LinearGradient>
          <RadialGradient id="lg-sun" cx="0.18" cy="0" r="0.85">
            <Stop offset="0" stopColor="#d9fff6" stopOpacity={0.3} />
            <Stop offset="0.5" stopColor="#9ff3e6" stopOpacity={0.07} />
            <Stop offset="1" stopColor="#9ff3e6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#lg-water)" />
        <Rect width={width} height={height * 0.8} fill="url(#lg-sun)" />
      </Svg>

      {/* Rayons de lumière qui se balancent. */}
      <Motion style={fill} opacity={[0.45, 1]} x={[-14, 14]} duration={8000}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="lg-ray" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#e8fffa" stopOpacity={0.2} />
              <Stop offset="1" stopColor="#e8fffa" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[
            [0.02, 0.1, 0.1],
            [0.2, 0.07, 0.15],
            [0.4, 0.12, 0.2],
            [0.62, 0.06, 0.12],
            [0.8, 0.09, 0.17],
          ].map(([at, thickness, spread], i) => {
            const x0 = width * at;
            const x1 = x0 + width * spread * 3.2;
            return (
              <Path
                key={i}
                d={`M${x0} 0L${x0 + width * thickness} 0L${x1 + width * thickness * 1.8} ${height * 0.82}L${x1} ${height * 0.82}Z`}
                fill="url(#lg-ray)"
                fillOpacity={0.7 + (i % 2) * 0.3}
              />
            );
          })}
        </Svg>
      </Motion>

      {/* Reflets de la surface : deux jeux de lignes qui glissent en sens inverse. */}
      <Motion
        style={{ position: 'absolute', left: -WAVE_PERIOD, top: 0 }}
        x={[0, WAVE_PERIOD]}
        mode="restart"
        linear
        duration={16000}
      >
        {reflections(0, 0.12)}
      </Motion>
      <Motion
        style={{ position: 'absolute', left: -WAVE_PERIOD, top: 0 }}
        x={[0, -WAVE_PERIOD]}
        mode="restart"
        linear
        duration={22000}
      >
        {reflections(14, 0.09)}
      </Motion>

      {/* Bancs de poissons. */}
      <Motion style={{ position: 'absolute', left: 0, top: height * 0.43 }} x={[-150, width + 20]} mode="restart" linear duration={42000} delay={3000}>
        <Motion y={[-7, 7]} duration={4200}>
          <School main="#ff8f77" tail="#ff6f5e" />
        </Motion>
      </Motion>
      <Motion style={{ position: 'absolute', left: 0, top: height * 0.62 }} x={[width + 20, -150]} mode="restart" linear duration={58000} delay={12000}>
        <Motion y={[6, -6]} duration={5200}>
          <School main="#ffd97d" tail="#ffb84d" flip />
        </Motion>
      </Motion>

      {/* Bulles qui montent. */}
      {scene.bubbles.map((bubble, i) => {
        const box = bubble.r * 2 + 4;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: bubble.x - box / 2, top: height - box }}
            y={[0, -bubble.travel]}
            x={[0, bubble.drift]}
            opacity={[0, 0.95, 0.95, 0]}
            mode="restart"
            linear
            duration={bubble.duration}
            delay={bubble.delay}
          >
            <Svg width={box} height={box}>
              <Circle cx={box / 2} cy={box / 2} r={bubble.r} fill="#e8fffa" fillOpacity={0.1} stroke="#e8fffa" strokeOpacity={0.6} strokeWidth={1.2} />
              <Circle cx={box / 2 - bubble.r * 0.35} cy={box / 2 - bubble.r * 0.35} r={Math.max(0.8, bubble.r * 0.22)} fill="#ffffff" fillOpacity={0.85} />
            </Svg>
          </Motion>
        );
      })}

      {/* Le fond : sable et coraux. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="lg-sand" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ecd9a6" stopOpacity={0.8} />
            <Stop offset="1" stopColor="#8d7a4d" stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Path
          d={`M0 ${scene.floor + height * 0.05}C${width * 0.25} ${scene.floor - height * 0.012} ${width * 0.45} ${scene.floor + height * 0.05} ${width * 0.65} ${scene.floor + height * 0.02}S${width * 0.92} ${scene.floor - height * 0.01} ${width} ${scene.floor + height * 0.03}V${height}H0Z`}
          fill="url(#lg-sand)"
        />
      </Svg>
      {[
        { segments: scene.leftCoral, color: '#ff8f77', tip: '#ffb4a3' },
        { segments: scene.rightCoral, color: '#ff9ebb', tip: '#ffc6d8' },
        { segments: scene.smallCoral, color: '#b9a4ff', tip: '#d6caff' },
      ].map(({ segments, color, tip }, i) => (
        <Motion key={i} style={fill} rotate={[-0.8, 0.8]} duration={6000 + i * 900} delay={i * 600}>
          <Svg width={width} height={height}>
            {segments.map((segment, j) => (
              <Path key={j} d={segment.d} stroke={color} strokeWidth={segment.w} strokeLinecap="round" fill="none" strokeOpacity={0.95} />
            ))}
            {segments.map((segment, j) => segment.tip && <Circle key={`t${j}`} cx={segment.tip[0]} cy={segment.tip[1]} r={3.6} fill={tip} />)}
          </Svg>
        </Motion>
      ))}
      {scene.weeds.map((weed, i) => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: weed.x - 16, top: scene.floor + height * 0.05 - weed.h, width: 32, height: weed.h, transformOrigin: '50% 100%' }}
          rotate={[-4, 4]}
          duration={weed.duration}
          delay={weed.delay}
        >
          <Svg width={32} height={weed.h}>
            <Path
              d={`M16 ${weed.h}C4 ${weed.h * 0.7} 28 ${weed.h * 0.4} 16 0`}
              fill="none"
              stroke="#35c9a6"
              strokeOpacity={0.75}
              strokeWidth={5}
              strokeLinecap="round"
            />
          </Svg>
        </Motion>
      ))}
      {/* Les profondeurs assombrissent le bas, pour que le fond reste discret derrière l'interface. */}
      <Svg width={width} height={height * 0.3} style={{ position: 'absolute', left: 0, top: height * 0.7 }}>
        <Defs>
          <LinearGradient id="lg-depth" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#031c27" stopOpacity={0} />
            <Stop offset="1" stopColor="#031c27" stopOpacity={0.4} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height * 0.3} fill="url(#lg-depth)" />
      </Svg>
    </View>
  );
}

/** Zone d'équipe : la lumière qui tombe de la surface, des vagues et quelques bulles. */
export const LagonSkin = memo(function LagonSkin({ width, height, seed, onLight }: SkinProps) {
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
