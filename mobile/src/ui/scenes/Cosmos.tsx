/** Cosmos : une nuit profonde, des nébuleuses, une planète à anneau et des étoiles qui scintillent. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Motion } from './motion';
import { noise, speckles } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;

function starField(count: number, width: number, height: number, salt: number, rMin: number, rMax: number) {
  return Array.from({ length: count }, (_, i) => {
    const tint = noise(i + salt + 509);
    return {
      x: noise(i + salt) * width,
      y: noise(i + salt + 101) * height,
      r: rMin + noise(i + salt + 307) * (rMax - rMin),
      color: tint < 0.68 ? '#ffffff' : tint < 0.88 ? '#cfe0ff' : '#ffe6bd',
      alpha: 0.5 + noise(i + salt + 409) * 0.5,
    };
  });
}

/** Étoile à quatre branches, centrée sur l'origine. */
const sparklePath = (s: number) => {
  const k = s * 0.16;
  return `M0 ${-s}L${k} ${-k}L${s} 0L${k} ${k}L0 ${s}L${-k} ${k}L${-s} 0L${-k} ${-k}Z`;
};

function Planet({ R }: { R: number }) {
  const W = R * 4.4;
  const H = R * 3.2;
  const cx = W / 2;
  const cy = H / 2;
  const tilt = `rotate(-16 ${cx} ${cy})`;
  const ring = (rx: number, ry: number, width: number, opacity: number) => (
    <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="url(#cs-ring)" strokeWidth={width} strokeOpacity={opacity} />
  );
  const bands: [number, number, string, number][] = [
    [-0.55, 0.07, '#fff3d6', 0.2],
    [-0.22, 0.12, '#7a2f63', 0.22],
    [0.12, 0.08, '#fff3d6', 0.16],
    [0.42, 0.13, '#5a2457', 0.26],
  ];
  return (
    <Svg width={W} height={H}>
      <Defs>
        <RadialGradient id="cs-body" cx={cx} cy={cy} r={R} fx={cx - R * 0.4} fy={cy - R * 0.42} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ffe9c2" />
          <Stop offset="0.38" stopColor="#f3a760" />
          <Stop offset="0.76" stopColor="#b4506a" />
          <Stop offset="1" stopColor="#4a2358" />
        </RadialGradient>
        <RadialGradient id="cs-shade" cx={cx - R * 0.5} cy={cy - R * 0.5} r={R * 1.75} gradientUnits="userSpaceOnUse">
          <Stop offset="0.52" stopColor="#080720" stopOpacity={0} />
          <Stop offset="1" stopColor="#080720" stopOpacity={0.8} />
        </RadialGradient>
        <LinearGradient id="cs-ring" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffd9a0" stopOpacity={0.55} />
          <Stop offset="0.5" stopColor="#fff0cf" stopOpacity={1} />
          <Stop offset="1" stopColor="#ffd9a0" stopOpacity={0.55} />
        </LinearGradient>
        <ClipPath id="cs-disc">
          <Circle cx={cx} cy={cy} r={R} />
        </ClipPath>
        <ClipPath id="cs-front">
          <Rect x={0} y={cy} width={W} height={H} />
        </ClipPath>
      </Defs>
      {/* Le dos de l'anneau passe derrière la planète. */}
      <G transform={tilt}>
        {ring(R * 1.95, R * 0.5, R * 0.16, 0.55)}
        {ring(R * 1.6, R * 0.4, R * 0.05, 0.9)}
      </G>
      <Circle cx={cx} cy={cy} r={R} fill="url(#cs-body)" />
      <G clipPath="url(#cs-disc)">
        {bands.map(([offset, thickness, color, opacity]) => (
          <Ellipse key={offset} cx={cx} cy={cy + R * offset} rx={R * 1.1} ry={R * thickness} fill={color} fillOpacity={opacity} />
        ))}
      </G>
      <Circle cx={cx} cy={cy} r={R} fill="url(#cs-shade)" />
      {/* Le devant de l'anneau, par-dessus. */}
      <G transform={tilt}>
        <G clipPath="url(#cs-front)">
          {ring(R * 1.95, R * 0.5, R * 0.16, 0.55)}
          {ring(R * 1.6, R * 0.4, R * 0.05, 0.9)}
        </G>
      </G>
    </Svg>
  );
}

function Moon({ r }: { r: number }) {
  return (
    <Svg width={r * 2} height={r * 2}>
      <Defs>
        <RadialGradient id="cs-moon" cx={r} cy={r} r={r} fx={r * 0.65} fy={r * 0.6} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#f4f7ff" />
          <Stop offset="0.6" stopColor="#9aa6d6" />
          <Stop offset="1" stopColor="#2a3266" />
        </RadialGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r} fill="url(#cs-moon)" />
    </Svg>
  );
}

function ShootingStar({ length }: { length: number }) {
  return (
    <Svg width={length + 6} height={6}>
      <Defs>
        <LinearGradient id="cs-tail" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#bcd4ff" stopOpacity={0} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Line x1={0} y1={3} x2={length} y2={3} stroke="url(#cs-tail)" strokeWidth={2} strokeLinecap="round" />
      <Circle cx={length} cy={3} r={2.4} fill="#ffffff" />
    </Svg>
  );
}

export function CosmosScene({ width, height }: SceneProps) {
  const scene = useMemo(() => {
    const sparkles = Array.from({ length: 7 }, (_, i) => ({
      x: 0.08 + noise(i + 61) * 0.84,
      y: 0.05 + noise(i + 83) * 0.8,
      size: 5 + noise(i + 97) * 5,
      duration: 2400 + noise(i + 131) * 2400,
      delay: noise(i + 149) * 3000,
    }));
    return {
      far: [starField(52, width, height, 3, 0.45, 1.0), starField(52, width, height, 19, 0.45, 1.0), starField(44, width, height, 37, 0.7, 1.3)],
      sparkles,
    };
  }, [width, height]);

  const R = Math.min(width * 0.11, 46);
  // À droite et à mi-hauteur : ni sous le bouton « + » du bas, ni sous les textes d'aide.
  const planetX = width * 0.82;
  const planetY = height * 0.7;

  return (
    <View style={fill} pointerEvents="none">
      {/* Ciel et vignette. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="cs-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0b1134" />
            <Stop offset="0.55" stopColor="#161d4d" />
            <Stop offset="1" stopColor="#070a1f" />
          </LinearGradient>
          <RadialGradient id="cs-vignette" cx="0.5" cy="0.5" r="0.78">
            <Stop offset="0.5" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.5} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#cs-sky)" />
        <Rect width={width} height={height} fill="url(#cs-vignette)" />
      </Svg>

      {/* Nébuleuses, qui respirent lentement. */}
      <Motion style={fill} opacity={[0.78, 1]} x={[-10, 10]} y={[-8, 8]} duration={19000}>
        <Svg width={width} height={height}>
          <Defs>
            {[
              ['violet', '#8a5cf0', 0.5],
              ['azur', '#2f9be0', 0.36],
              ['rose', '#e062c4', 0.3],
            ].map(([id, color, alpha]) => (
              <RadialGradient key={id as string} id={`cs-neb-${id}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={color as string} stopOpacity={alpha as number} />
                <Stop offset="0.5" stopColor={color as string} stopOpacity={(alpha as number) * 0.4} />
                <Stop offset="1" stopColor={color as string} stopOpacity={0} />
              </RadialGradient>
            ))}
          </Defs>
          <Rect x={-width * 0.15} y={height * 0.0} width={width * 1.1} height={height * 0.46} fill="url(#cs-neb-violet)" />
          <Rect x={width * 0.3} y={height * 0.34} width={width * 0.95} height={height * 0.34} fill="url(#cs-neb-azur)" />
          <Rect x={-width * 0.2} y={height * 0.62} width={width * 1.0} height={height * 0.4} fill="url(#cs-neb-rose)" />
        </Svg>
      </Motion>

      {/* Étoiles lointaines : trois groupes qui scintillent chacun à son rythme. */}
      {scene.far.map((stars, group) => (
        <Motion
          key={group}
          style={fill}
          opacity={group === 1 ? [1, 0.3] : [0.3, 1]}
          duration={[3400, 4300, 5200][group]}
          delay={group * 700}
        >
          <Svg width={width} height={height}>
            {stars.map((star, i) => (
              <Circle key={i} cx={star.x} cy={star.y} r={star.r} fill={star.color} fillOpacity={star.alpha} />
            ))}
          </Svg>
        </Motion>
      ))}

      {/* Étoiles brillantes. */}
      {scene.sparkles.map((sparkle, i) => {
        const box = sparkle.size * 4;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: sparkle.x * width - box / 2, top: sparkle.y * height - box / 2, width: box, height: box }}
            opacity={[0.35, 1]}
            scale={[0.65, 1.15]}
            duration={sparkle.duration}
            delay={sparkle.delay}
          >
            <Svg width={box} height={box}>
              <Defs>
                <RadialGradient id={`cs-glow-${i}`} cx={box / 2} cy={box / 2} r={box / 2} gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor="#bcd4ff" stopOpacity={0.5} />
                  <Stop offset="1" stopColor="#bcd4ff" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={box / 2} cy={box / 2} r={box / 2} fill={`url(#cs-glow-${i})`} />
              <Path d={sparklePath(sparkle.size)} transform={`translate(${box / 2} ${box / 2})`} fill="#ffffff" />
            </Svg>
          </Motion>
        );
      })}

      {/* Étoiles filantes, rares. */}
      {[
        { left: 0.1, top: 0.09, dx: 0.5, dy: 0.2, delay: 2500, pause: 9000 },
        { left: 0.42, top: 0.3, dx: 0.45, dy: 0.17, delay: 8000, pause: 13000 },
      ].map((meteor, i) => {
        const dx = meteor.dx * width;
        const dy = meteor.dy * height;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <Motion
            key={i}
            style={{ position: 'absolute', left: meteor.left * width, top: meteor.top * height }}
            x={[0, dx]}
            y={[0, dy]}
            opacity={[0, 1, 1, 0]}
            mode="restart"
            linear
            duration={1300}
            delay={meteor.delay}
            pause={meteor.pause}
          >
            <View style={{ transform: [{ rotate: `${angle}deg` }] }}>
              <ShootingStar length={90} />
            </View>
          </Motion>
        );
      })}

      {/* Petite lune lointaine, à gauche. */}
      <View style={{ position: 'absolute', left: width * 0.1, top: height * 0.6 }} pointerEvents="none">
        <Moon r={9} />
      </View>

      {/* La planète, qui flotte à peine. */}
      <Motion
        style={{ position: 'absolute', left: planetX - R * 2.2, top: planetY - R * 1.6 }}
        y={[-4, 4]}
        rotate={[-1.2, 1.2]}
        duration={10000}
      >
        <Planet R={R} />
      </Motion>
    </View>
  );
}

/** Zone d'équipe : un reflet, des orbites, une poussière d'étoiles et deux étoiles brillantes. */
export const CosmosSkin = memo(function CosmosSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#0a0f24' : '#ffffff';
  const stars = useMemo(() => speckles({ width, height }, seed, 1 / 6500, 12, 48), [width, height, seed]);
  const reach = Math.min(width, height);
  // Deux étoiles brillantes, loin du nom en haut à gauche et du score au centre.
  const bright = [
    [width * (0.72 + noise(seed + 5) * 0.18), height * (0.1 + noise(seed + 9) * 0.12), 6],
    [width * (0.1 + noise(seed + 22) * 0.18), height * (0.8 + noise(seed + 31) * 0.1), 8],
  ];
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zc-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={onLight ? 0.26 : 0.18} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#0a0f24" stopOpacity={onLight ? 0.2 : 0.34} />
        </LinearGradient>
        <RadialGradient id="zc-glow" cx="0.12" cy="0" r="0.95">
          <Stop offset="0" stopColor="#dfe8ff" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#dfe8ff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zc-sheen)" />
      <Rect width={width} height={height} fill="url(#zc-glow)" />
      {/* Orbites, centrées sur le coin du bas. */}
      <Circle cx={width} cy={height} r={reach * 0.8} fill="none" stroke={ink} strokeOpacity={0.12} strokeWidth={1.2} />
      <Circle cx={width} cy={height} r={reach * 1.1} fill="none" stroke={ink} strokeOpacity={0.08} strokeWidth={1.2} />
      {stars.map((star, i) => (
        <Circle key={i} cx={star.x} cy={star.y} r={0.5 + star.r * 0.9} fill={ink} fillOpacity={0.25 + star.alpha * 0.55} />
      ))}
      {bright.map(([x, y, size], i) => (
        <Path key={i} d={sparklePath(size)} transform={`translate(${x} ${y})`} fill={ink} fillOpacity={0.7} />
      ))}
    </Svg>
  );
});
