/** Sakura : une branche de cerisier en fleurs devant un soleil pâle, et des pétales qui tombent. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { noise } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;

/** Un pétale, échancré au bout, dans une boîte de 10 × 12 centrée sur l'origine. */
const PETAL = 'M0 6C-5 3 -5 -3 -2 -6L0 -4L2 -6C5 -3 5 3 0 6Z';

function Flower({ x, y, r, rotate = 0 }: { x: number; y: number; r: number; rotate?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      {[0, 72, 144, 216, 288].map(angle => (
        <Path key={angle} d={PETAL} transform={`rotate(${angle}) translate(0 ${-r * 0.5}) scale(${r / 12})`} fill="#f9c0d2" />
      ))}
      {[0, 72, 144, 216, 288].map(angle => (
        <Path key={`v${angle}`} d={PETAL} transform={`rotate(${angle}) translate(0 ${-r * 0.3}) scale(${r / 24})`} fill="#f38fb0" fillOpacity={0.6} />
      ))}
      <Circle r={r * 0.2} fill="#d94f84" />
      {[36, 108, 180, 252, 324].map(angle => (
        <Circle key={`s${angle}`} cx={Math.sin((angle * Math.PI) / 180) * r * 0.32} cy={-Math.cos((angle * Math.PI) / 180) * r * 0.32} r={r * 0.07} fill="#ffe08a" />
      ))}
    </G>
  );
}

/** La branche, vue depuis le coin en haut à droite : bois, puis fleurs et boutons. */
function Branch({ width, height }: { width: number; height: number }) {
  const w = width;
  const h = height;
  return (
    <Svg width={w} height={h}>
      <Path d={`M${w + 6} ${h * 0.05}C${w * 0.8} ${h * 0.1} ${w * 0.55} ${h * 0.16} ${w * 0.06} ${h * 0.42}`} stroke="#9a6478" strokeWidth={7} strokeLinecap="round" fill="none" />
      <Path d={`M${w * 0.62} ${h * 0.2}C${w * 0.55} ${h * 0.34} ${w * 0.52} ${h * 0.5} ${w * 0.44} ${h * 0.66}`} stroke="#9a6478" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d={`M${w * 0.33} ${h * 0.38}C${w * 0.28} ${h * 0.2} ${w * 0.2} ${h * 0.12} ${w * 0.1} ${h * 0.08}`} stroke="#9a6478" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d={`M${w * 0.85} ${h * 0.1}C${w * 0.83} ${h * 0.22} ${w * 0.86} ${h * 0.34} ${w * 0.82} ${h * 0.46}`} stroke="#9a6478" strokeWidth={3} strokeLinecap="round" fill="none" />
      {[
        [0.07, 0.42, 13, 10],
        [0.17, 0.36, 11, 40],
        [0.28, 0.3, 12, 5],
        [0.1, 0.08, 10, 25],
        [0.22, 0.14, 12, 60],
        [0.44, 0.66, 12, 15],
        [0.5, 0.48, 11, 45],
        [0.55, 0.3, 13, 20],
        [0.7, 0.14, 12, 70],
        [0.82, 0.46, 11, 30],
        [0.86, 0.28, 12, 10],
        [0.94, 0.07, 10, 50],
      ].map(([x, y, r, rotate], i) => (
        <Flower key={i} x={w * x} y={h * y} r={r} rotate={rotate} />
      ))}
      {[
        [0.34, 0.26],
        [0.6, 0.22],
        [0.47, 0.58],
        [0.84, 0.38],
        [0.03, 0.47],
      ].map(([x, y]) => (
        <Circle key={x} cx={w * x} cy={h * y} r={3.6} fill="#ec7fa6" />
      ))}
    </Svg>
  );
}

export function SakuraScene({ width, height }: SceneProps) {
  const petals = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: width * (noise(i + 3) * 1.1 - 0.05),
        sway: [0, 24, -6, 30, 12].map(v => v * (noise(i + 13) > 0.5 ? 1 : -1)),
        size: 0.9 + noise(i + 23) * 0.7,
        color: ['#f9c0d2', '#f7a8c4', '#fbd3df'][i % 3],
        spin: 300 + noise(i + 33) * 400,
        duration: 9000 + noise(i + 43) * 8000,
        delay: noise(i + 53) * 10000,
        tumble: 900 + noise(i + 63) * 900,
      })),
    [width],
  );
  const branchW = width * 0.6;
  const branchH = height * 0.2;
  const peakX = width * 0.32;
  const peakY = height * 0.7;
  const base = height * 0.94;

  return (
    <View style={fill} pointerEvents="none">
      {/* Le ciel du matin. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="sk-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff8fa" />
            <Stop offset="0.6" stopColor="#fdebf2" />
            <Stop offset="1" stopColor="#f8dce8" />
          </LinearGradient>
          <RadialGradient id="sk-halo" cx={width * 0.7} cy={height * 0.3} r={width * 0.5} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#ffd6e2" stopOpacity={0.8} />
            <Stop offset="1" stopColor="#ffd6e2" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#sk-sky)" />
        <Rect width={width} height={height} fill="url(#sk-halo)" />
        <Circle cx={width * 0.7} cy={height * 0.3} r={width * 0.17} fill="#f6a9c0" fillOpacity={0.42} />
      </Svg>

      {/* Le mont au loin, dans la brume. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="sk-mount" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#c7a6cf" stopOpacity={0.6} />
            <Stop offset="1" stopColor="#e9d2e4" stopOpacity={0.2} />
          </LinearGradient>
        </Defs>
        <Path
          d={`M${peakX - width * 0.62} ${base}L${peakX - width * 0.05} ${peakY}Q${peakX} ${peakY - 4} ${peakX + width * 0.05} ${peakY}L${peakX + width * 0.66} ${base}Z`}
          fill="url(#sk-mount)"
        />
        <Path
          d={`M${peakX - width * 0.05} ${peakY}Q${peakX} ${peakY - 4} ${peakX + width * 0.05} ${peakY}L${peakX + width * 0.11} ${peakY + height * 0.035}L${peakX + width * 0.06} ${peakY + height * 0.028}L${peakX + width * 0.02} ${peakY + height * 0.04}L${peakX - width * 0.03} ${peakY + height * 0.027}L${peakX - width * 0.1} ${peakY + height * 0.036}Z`}
          fill="#ffffff"
          fillOpacity={0.85}
        />
        <Path d={`M0 ${base - height * 0.02}Q${width * 0.3} ${base - height * 0.06} ${width * 0.6} ${base - height * 0.015}T${width} ${base - height * 0.03}V${height}H0Z`} fill="#f2c9d9" fillOpacity={0.6} />
      </Svg>

      {/* Bancs de brume qui glissent. */}
      {[
        { top: 0.76, from: -30, to: 30, duration: 14000 },
        { top: 0.84, from: 25, to: -35, duration: 18000 },
      ].map((mist, i) => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: -width * 0.1, top: height * mist.top, width: width * 1.2, height: height * 0.07 }}
          x={[mist.from, mist.to]}
          duration={mist.duration}
        >
          <Svg width={width * 1.2} height={height * 0.07}>
            <Defs>
              <RadialGradient id={`sk-mist-${i}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor="#ffffff" stopOpacity={0.75} />
                <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={width * 0.6} cy={height * 0.035} rx={width * 0.6} ry={height * 0.035} fill={`url(#sk-mist-${i})`} />
          </Svg>
        </Motion>
      ))}

      {/* La branche, qui se balance depuis son attache. */}
      <Motion
        style={{ position: 'absolute', left: width - branchW, top: 0, width: branchW, height: branchH, transformOrigin: '100% 0%' }}
        rotate={[-1.4, 1.2]}
        duration={6400}
      >
        <Branch width={branchW} height={branchH} />
      </Motion>

      {/* Les pétales qui tombent en tournoyant. */}
      {petals.map((petal, i) => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: petal.x, top: -20, width: 16, height: 16 }}
          y={[0, height * 0.25, height * 0.5, height * 0.75, height + 20]}
          x={petal.sway}
          rotate={[0, petal.spin]}
          opacity={[0, 1, 1, 1, 0]}
          mode="restart"
          linear
          duration={petal.duration}
          delay={petal.delay}
        >
          <Motion scaleX={[1, 0.25]} duration={petal.tumble}>
            <Svg width={16} height={16}>
              <Path d={PETAL} transform={`translate(8 8) scale(${petal.size})`} fill={petal.color} />
            </Svg>
          </Motion>
        </Motion>
      ))}
    </View>
  );
}

/** Zone d'équipe : quelques pétales posés et une fleur dans le coin. */
export const SakuraSkin = memo(function SakuraSkin({ width, height, seed, onLight }: SkinProps) {
  // Des pétales roses sur une zone claire, blancs sur une zone foncée.
  const ink = onLight ? '#b02e60' : '#ffffff';
  const petals = useMemo(
    () =>
      Array.from({ length: Math.max(3, Math.min(8, Math.round(width / 45))) }, (_, i) => ({
        x: noise(seed + i * 5) * width,
        y: noise(seed + i * 5 + 1) * height,
        size: 1 + noise(seed + i * 5 + 2) * 0.9,
        angle: noise(seed + i * 5 + 3) * 360,
      })),
    [width, height, seed],
  );
  const r = Math.min(width, height) * 0.22;
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zs-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.3 : 0.22} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#4a2536" stopOpacity={onLight ? 0.12 : 0.22} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zs-sheen)" />
      {petals.map((petal, i) => (
        <Path key={i} d={PETAL} transform={`translate(${petal.x} ${petal.y}) rotate(${petal.angle}) scale(${petal.size})`} fill={ink} fillOpacity={onLight ? 0.2 : 0.32} />
      ))}
      {/* Une fleur en bas à droite, à moitié hors de la zone. */}
      <G transform={`translate(${width - r * 0.35} ${height - r * 0.3})`}>
        {[0, 72, 144, 216, 288].map(angle => (
          <Path key={angle} d={PETAL} transform={`rotate(${angle}) translate(0 ${-r * 0.5}) scale(${r / 12})`} fill={ink} fillOpacity={onLight ? 0.12 : 0.18} />
        ))}
      </G>
    </Svg>
  );
});
