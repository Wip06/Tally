/** Braise : une soirée au coin du feu, avec des flammes qui dansent et des braises qui s'envolent. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { noise, speckles } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;

/** Une flamme : large en bas, pointue en haut, dans une boîte `w` × `h` posée sur sa base. */
const flame = (w: number, h: number, lean: number) =>
  `M${w * 0.5} ${h}C${w * 0.05} ${h} ${w * 0.02} ${h * 0.62} ${w * 0.22} ${h * 0.42}C${w * 0.34} ${h * 0.3} ${w * (0.38 + lean)} ${h * 0.16} ${w * (0.5 + lean)} 0C${w * (0.58 + lean)} ${h * 0.2} ${w * 0.8} ${h * 0.3} ${w * 0.84} ${h * 0.5}C${w * 0.98} ${h * 0.68} ${w * 0.92} ${h} ${w * 0.5} ${h}Z`;

/** Les flammes, couche par couche : chacune vacille à son rythme, depuis sa base. */
const FLAMES = [
  { x: -0.42, w: 0.62, h: 0.86, lean: -0.08, color: '#c9395a', alpha: 0.7, duration: 1700 },
  { x: 0.12, w: 0.6, h: 0.78, lean: 0.1, color: '#c9395a', alpha: 0.7, duration: 2100 },
  { x: -0.3, w: 0.66, h: 1, lean: 0.04, color: '#ff6b4a', alpha: 0.85, duration: 1500 },
  { x: 0.02, w: 0.56, h: 0.74, lean: -0.06, color: '#ff8a3d', alpha: 0.9, duration: 1300 },
  { x: -0.18, w: 0.44, h: 0.6, lean: 0.05, color: '#ffb057', alpha: 0.95, duration: 1100 },
  { x: -0.08, w: 0.28, h: 0.38, lean: -0.03, color: '#ffe3a3', alpha: 0.95, duration: 900 },
];

export function BraiseScene({ width, height }: SceneProps) {
  // Le foyer, en bas à gauche, à moitié sous le bord : loin du bouton du bas à droite,
  // et les flammes s'arrêtent sous le texte d'aide de l'écran de jeu.
  const fireW = Math.min(width * 0.34, 150);
  const fireH = fireW * 0.8;
  const fireX = width * 0.2;
  const fireY = height + fireH * 0.15;

  const scene = useMemo(
    () => ({
      dust: speckles({ width, height }, 41, 1 / 4000, 40, 120),
      embers: Array.from({ length: 14 }, (_, i) => ({
        start: fireX + (noise(i + 3) - 0.5) * fireW * 0.6,
        rise: height * (0.35 + noise(i + 11) * 0.45),
        drift: [0, (noise(i + 19) - 0.3) * 40, (noise(i + 27) - 0.2) * 70, (noise(i + 35) - 0.1) * 110],
        r: 1.2 + noise(i + 43) * 2,
        hot: noise(i + 51) > 0.5,
        duration: 4200 + noise(i + 59) * 4200,
        delay: noise(i + 67) * 6000,
      })),
    }),
    [width, height, fireX, fireW],
  );

  return (
    <View style={fill} pointerEvents="none">
      {/* La pièce, sombre et chaude. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="br-room" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#170b11" />
            <Stop offset="0.55" stopColor="#26131c" />
            <Stop offset="1" stopColor="#3a1a1d" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#br-room)" />
        {scene.dust.map((dot, i) => (
          <Circle key={i} cx={dot.x} cy={dot.y} r={0.5 + dot.r * 0.8} fill="#ffc8a0" fillOpacity={0.04 + dot.alpha * 0.06} />
        ))}
      </Svg>

      {/* La lueur du feu sur les murs : elle vacille, sur deux rythmes qui se mêlent. */}
      <Motion style={fill} opacity={[0.75, 1, 0.82, 0.95, 0.7]} duration={3100}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="br-glow" cx={fireX} cy={fireY} r={height * 0.85} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ff8a5b" stopOpacity={0.5} />
              <Stop offset="0.35" stopColor="#c9395a" stopOpacity={0.18} />
              <Stop offset="1" stopColor="#c9395a" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#br-glow)" />
        </Svg>
      </Motion>
      <Motion style={fill} opacity={[1, 0.55, 0.9]} duration={1900} delay={400}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="br-core" cx={fireX} cy={fireY} r={fireW * 1.6} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffc857" stopOpacity={0.4} />
              <Stop offset="1" stopColor="#ff8a5b" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#br-core)" />
        </Svg>
      </Motion>

      {/* Fumée qui monte doucement. */}
      {[0, 1].map(i => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: fireX - fireW * 0.6, top: fireY - fireH * 2.6, width: fireW * 1.2, height: fireH * 1.6 }}
          y={[fireH * 0.6, -fireH * 0.6]}
          x={[0, 18 - i * 30]}
          opacity={[0, 0.9, 0]}
          scale={[0.7, 1.3]}
          mode="restart"
          linear
          duration={9000}
          delay={i * 4500}
        >
          <Svg width={fireW * 1.2} height={fireH * 1.6}>
            <Defs>
              <RadialGradient id={`br-smoke-${i}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor="#c9a7a6" stopOpacity={0.09} />
                <Stop offset="1" stopColor="#c9a7a6" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={fireW * 0.6} cy={fireH * 0.8} rx={fireW * 0.6} ry={fireH * 0.8} fill={`url(#br-smoke-${i})`} />
          </Svg>
        </Motion>
      ))}

      {/* Les flammes. */}
      {FLAMES.map((f, i) => {
        const w = fireW * f.w;
        const h = fireH * f.h;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: fireX + fireW * f.x, top: fireY - fireH * 0.12 - h, width: w, height: h, transformOrigin: '50% 100%' }}
            scale={[0.92, 1.06, 0.97, 1.02]}
            rotate={[-2.5, 2, -1, 2.5]}
            duration={f.duration}
            delay={i * 170}
          >
            <Svg width={w} height={h}>
              <Path d={flame(w, h, f.lean)} fill={f.color} fillOpacity={f.alpha} />
            </Svg>
          </Motion>
        );
      })}

      {/* Les bûches, et la braise qui rougeoie dans leurs fentes. */}
      <Svg width={width} height={height} style={fill}>
        <G transform={`translate(${fireX} ${fireY - fireH * 0.1})`}>
          <G transform="rotate(-12)">
            <Rect x={-fireW * 0.55} y={-11} width={fireW * 0.95} height={22} rx={11} fill="#3b2219" />
            <Ellipse cx={fireW * 0.4} cy={0} rx={9} ry={11} fill="#6b4130" />
          </G>
          <G transform="rotate(14)">
            <Rect x={-fireW * 0.42} y={-10} width={fireW * 0.9} height={20} rx={10} fill="#2e1913" />
            <Ellipse cx={-fireW * 0.42 + 8} cy={0} rx={8} ry={10} fill="#5c3626" />
          </G>
        </G>
      </Svg>
      <Motion style={fill} opacity={[0.5, 1, 0.7, 1]} duration={2300}>
        <Svg width={width} height={height}>
          <G transform={`translate(${fireX} ${fireY - fireH * 0.1})`}>
            <Path d={`M${-fireW * 0.32} ${-2}l14 3l10 -4l12 3M${fireW * 0.05} ${4}l12 -3l9 4`} stroke="#ff8a3d" strokeWidth={2.4} strokeLinecap="round" fill="none" />
            <Ellipse cx={0} cy={6} rx={fireW * 0.4} ry={6} fill="#ff6b4a" fillOpacity={0.55} />
          </G>
        </Svg>
      </Motion>

      {/* Les braises qui s'envolent. */}
      {scene.embers.map((ember, i) => {
        const box = ember.r * 6;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: ember.start - box / 2, top: fireY - fireH * 0.7 - box / 2, width: box, height: box }}
            y={[0, -ember.rise * 0.33, -ember.rise * 0.66, -ember.rise]}
            x={ember.drift}
            opacity={[0, 1, 0.8, 0]}
            mode="restart"
            linear
            duration={ember.duration}
            delay={ember.delay}
          >
            <Svg width={box} height={box}>
              <Defs>
                <RadialGradient id={`br-ember-${i}`} cx="0.5" cy="0.5" r="0.5">
                  <Stop offset="0" stopColor={ember.hot ? '#ffe3a3' : '#ff8a5b'} stopOpacity={1} />
                  <Stop offset="0.3" stopColor={ember.hot ? '#ffc857' : '#ff6b4a'} stopOpacity={0.8} />
                  <Stop offset="1" stopColor="#ff6b4a" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={box / 2} cy={box / 2} r={box / 2} fill={`url(#br-ember-${i})`} />
            </Svg>
          </Motion>
        );
      })}

      {/* Les coins de la pièce restent dans l'ombre. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <RadialGradient id="br-vignette" cx="0.4" cy="0.75" r="0.85">
            <Stop offset="0.5" stopColor="#0a0408" stopOpacity={0} />
            <Stop offset="1" stopColor="#0a0408" stopOpacity={0.55} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#br-vignette)" />
      </Svg>
    </View>
  );
}

/** Zone d'équipe : la lueur du feu qui monte d'en bas, et quelques braises. */
export const BraiseSkin = memo(function BraiseSkin({ width, height, seed, onLight }: SkinProps) {
  // Des étincelles : orangées sur une zone claire, dorées sur une zone foncée.
  const ink = onLight ? '#d9480f' : '#fff3d6';
  const embers = useMemo(
    () =>
      speckles({ width, height }, seed, 1 / 9000, 6, 24).map(dot => ({
        ...dot,
        // Plus nombreuses près du bas, d'où elles montent.
        y: height * (1 - (dot.y / height) ** 1.8 * 0.85),
      })),
    [width, height, seed],
  );
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zb-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff3e6" stopOpacity={onLight ? 0.22 : 0.16} />
          <Stop offset="0.45" stopColor="#fff3e6" stopOpacity={0} />
          <Stop offset="1" stopColor="#1c0f15" stopOpacity={onLight ? 0.16 : 0.3} />
        </LinearGradient>
        <RadialGradient id="zb-fire" cx="0.25" cy="1.05" r="0.9">
          <Stop offset="0" stopColor="#ffc857" stopOpacity={0.4} />
          <Stop offset="0.5" stopColor="#ff8a5b" stopOpacity={0.14} />
          <Stop offset="1" stopColor="#ff8a5b" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zb-sheen)" />
      <Rect width={width} height={height} fill="url(#zb-fire)" />
      {embers.map((ember, i) => (
        <G key={i}>
          <Circle cx={ember.x} cy={ember.y} r={3 + ember.r * 3} fill={onLight ? '#ff8a3d' : '#ffc857'} fillOpacity={0.14} />
          <Circle cx={ember.x} cy={ember.y} r={0.9 + ember.r * 1.3} fill={ink} fillOpacity={0.45 + ember.alpha * 0.35} />
        </G>
      ))}
    </Svg>
  );
});
