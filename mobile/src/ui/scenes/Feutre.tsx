/** Feutre : le tapis vert d'une table de jeu, sous une lampe, avec des cartes et des jetons. */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text } from 'react-native-svg';

import { isRed, placeSuit, SUIT_PATHS, SUITS, type Suit } from './cards';
import { Motion } from './motion';
import { noise, speckles } from './random';
import type { SceneProps, SkinProps } from './types';

const fill = StyleSheet.absoluteFill;
const GOLD = '#e2b13c';
const CARD_W = 52;
const CARD_H = 74;

function Card({ rank, suit }: { rank: string; suit: Suit }) {
  const ink = isRed(suit) ? '#c0392b' : '#1d2422';
  return (
    <G>
      <Rect x={1.5} y={2.5} width={CARD_W} height={CARD_H} rx={6} fill="#000000" fillOpacity={0.35} />
      <Rect width={CARD_W} height={CARD_H} rx={6} fill="#fbf7ec" stroke="#d9cfb4" strokeWidth={1} />
      <Text x={7} y={16} fontSize={13} fontWeight="bold" fill={ink}>
        {rank}
      </Text>
      <Path d={SUIT_PATHS[suit]} transform={placeSuit(11, 24, 9)} fill={ink} />
      <Path d={SUIT_PATHS[suit]} transform={placeSuit(CARD_W / 2, CARD_H / 2 + 4, 24)} fill={ink} />
    </G>
  );
}

/** Une pile de jetons vue de biais. */
function Stack({ x, y, count, color, edge }: { x: number; y: number; count: number; color: string; edge: string }) {
  const layers = Array.from({ length: count }, (_, i) => y - i * 4.5);
  const top = layers[layers.length - 1];
  return (
    <G>
      <Ellipse cx={x + 3} cy={y + 6} rx={19} ry={7} fill="#000000" fillOpacity={0.3} />
      {layers.map(ly => (
        <G key={ly}>
          <Ellipse cx={x} cy={ly + 3} rx={17} ry={7} fill={edge} />
          <Ellipse cx={x} cy={ly} rx={17} ry={7} fill={color} />
        </G>
      ))}
      <Ellipse cx={x} cy={top} rx={17} ry={7} fill="none" stroke="#ffffff" strokeOpacity={0.9} strokeWidth={2.4} strokeDasharray="4 5" />
      <Ellipse cx={x} cy={top} rx={10} ry={4} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1} />
    </G>
  );
}

/** Un jeton posé à plat. */
function Chip({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <G>
      <Circle cx={x + 2} cy={y + 3} r={15} fill="#000000" fillOpacity={0.3} />
      <Circle cx={x} cy={y} r={15} fill={color} />
      <Circle cx={x} cy={y} r={12.5} fill="none" stroke="#ffffff" strokeOpacity={0.9} strokeWidth={4} strokeDasharray="5 4.8" />
      <Circle cx={x} cy={y} r={7.5} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1} />
    </G>
  );
}

const sparkle = (s: number) => {
  const k = s * 0.18;
  return `M0 ${-s}L${k} ${-k}L${s} 0L${k} ${k}L0 ${s}L${-k} ${k}L${-s} 0L${-k} ${-k}Z`;
};

export function FeutreScene({ width, height }: SceneProps) {
  const scene = useMemo(() => {
    // La bande imprimée sur la table : un arc, et les quatre couleurs qui le suivent.
    const cx = width / 2;
    const cy = height * 0.1;
    const r = height * 0.46;
    const half = Math.min(width / 2, r - 1);
    const dy = Math.sqrt(r * r - half * half);
    const right = Math.atan2(dy, half);
    const left = Math.atan2(dy, -half);
    const count = 9;
    const suits = Array.from({ length: count }, (_, i) => {
      const angle = right + ((left - right) * (i + 0.5)) / count;
      return {
        x: cx + Math.cos(angle) * (r + 12),
        y: cy + Math.sin(angle) * (r + 12),
        rotate: (angle * 180) / Math.PI - 90,
        suit: SUITS[i % 4],
      };
    });
    return {
      felt: speckles({ width, height }, 5, 1 / 900, 150, 420),
      arc: { cx, cy, r, half, dy },
      suits,
      motes: Array.from({ length: 10 }, (_, i) => ({
        x: width * (0.22 + noise(i + 3) * 0.56),
        y: height * (0.12 + noise(i + 13) * 0.45),
        r: 0.8 + noise(i + 23) * 1.4,
        duration: 7000 + noise(i + 33) * 6000,
        delay: noise(i + 43) * 4000,
      })),
    };
  }, [width, height]);

  const { arc } = scene;
  const fanX = width * 0.16;
  const fanY = height * 0.985;

  return (
    <View style={fill} pointerEvents="none">
      {/* Le tapis, et sa texture. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <LinearGradient id="ft-felt" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0f3125" />
            <Stop offset="0.5" stopColor="#14402f" />
            <Stop offset="1" stopColor="#0a2219" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#ft-felt)" />
        {scene.felt.map((dot, i) => (
          <Circle
            key={i}
            cx={dot.x}
            cy={dot.y}
            r={0.5 + dot.r * 0.7}
            fill={i % 3 ? '#9fd8b4' : '#000000'}
            fillOpacity={0.05 + dot.alpha * 0.07}
          />
        ))}
      </Svg>

      {/* La lampe au-dessus de la table, qui respire à peine. */}
      <Motion style={fill} opacity={[0.82, 1]} duration={7000}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="ft-lamp" cx="0.5" cy="0.4" r="0.62">
              <Stop offset="0" stopColor="#7cc79a" stopOpacity={0.34} />
              <Stop offset="0.55" stopColor="#3f8a5f" stopOpacity={0.12} />
              <Stop offset="1" stopColor="#3f8a5f" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#ft-lamp)" />
        </Svg>
      </Motion>

      {/* Ce qui est imprimé sur le tapis : surpiqûre du bord, arc et couleurs. */}
      <Svg width={width} height={height} style={fill}>
        <Rect x={10} y={10} width={width - 20} height={height - 20} rx={28} fill="none" stroke={GOLD} strokeOpacity={0.28} strokeWidth={1.5} strokeDasharray="7 6" />
        <Path
          d={`M${arc.cx - arc.half} ${arc.cy + arc.dy}A${arc.r} ${arc.r} 0 0 0 ${arc.cx + arc.half} ${arc.cy + arc.dy}`}
          fill="none"
          stroke={GOLD}
          strokeOpacity={0.3}
          strokeWidth={1.6}
        />
        <Path
          d={`M${arc.cx - arc.half} ${arc.cy + arc.dy + 24}A${arc.r + 24} ${arc.r + 24} 0 0 0 ${arc.cx + arc.half} ${arc.cy + arc.dy + 24}`}
          fill="none"
          stroke={GOLD}
          strokeOpacity={0.3}
          strokeWidth={1.6}
        />
        {scene.suits.map((mark, i) => (
          <Path key={i} d={SUIT_PATHS[mark.suit]} transform={placeSuit(mark.x, mark.y, 11, mark.rotate)} fill={GOLD} fillOpacity={0.32} />
        ))}
      </Svg>

      {/* Fumée qui traîne dans la lumière. */}
      {[
        { top: 0.18, duration: 26000, from: -40, to: 50 },
        { top: 0.36, duration: 33000, from: 40, to: -50 },
      ].map((smoke, i) => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: width * 0.05, top: height * smoke.top, width: width * 0.9, height: height * 0.16 }}
          x={[smoke.from, smoke.to]}
          opacity={[0.6, 1, 0.6]}
          duration={smoke.duration}
          delay={i * 5000}
        >
          <Svg width={width * 0.9} height={height * 0.16}>
            <Defs>
              <RadialGradient id={`ft-smoke-${i}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor="#e9f5ec" stopOpacity={0.07} />
                <Stop offset="1" stopColor="#e9f5ec" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={width * 0.45} cy={height * 0.08} rx={width * 0.45} ry={height * 0.08} fill={`url(#ft-smoke-${i})`} />
          </Svg>
        </Motion>
      ))}

      {/* Les cartes et les jetons. */}
      <Svg width={width} height={height} style={fill}>
        {[
          { rank: 'A', suit: 'spade' as const, angle: -24 },
          { rank: 'K', suit: 'heart' as const, angle: -6 },
          { rank: 'A', suit: 'diamond' as const, angle: 12 },
        ].map((card, i) => (
          <G key={i} transform={`translate(${fanX} ${fanY}) rotate(${card.angle}) translate(${-CARD_W / 2} ${-CARD_H - 4})`}>
            <Card rank={card.rank} suit={card.suit} />
          </G>
        ))}
        <Stack x={width * 0.87} y={height * 0.5} count={6} color="#c0392b" edge="#7d211a" />
        <Stack x={width * 0.87 - 30} y={height * 0.5 + 16} count={3} color="#2e5fa8" edge="#1b3a6b" />
        <Chip x={width * 0.75} y={height * 0.58} color="#1d2422" />
        <Chip x={width * 0.09} y={height * 0.4} color="#c0392b" />
      </Svg>

      {/* Un éclat sur la pile de jetons. */}
      <Motion
        style={{ position: 'absolute', left: width * 0.87 - 2, top: height * 0.5 - 40, width: 24, height: 24 }}
        opacity={[0, 0, 1, 0]}
        scale={[0.4, 0.4, 1, 0.4]}
        mode="restart"
        duration={1600}
        pause={4200}
        delay={1500}
      >
        <Svg width={24} height={24}>
          <Path d={sparkle(10)} transform="translate(12 12)" fill="#fffbe8" />
        </Svg>
      </Motion>

      {/* Poussière qui flotte sous la lampe. */}
      {scene.motes.map((mote, i) => (
        <Motion
          key={i}
          style={{ position: 'absolute', left: mote.x, top: mote.y, width: 8, height: 8 }}
          x={[0, 10, -6, 4]}
          y={[0, -14, -26, -38]}
          opacity={[0.2, 0.9, 0.6, 0.15]}
          duration={mote.duration}
          delay={mote.delay}
        >
          <Svg width={8} height={8}>
            <Circle cx={4} cy={4} r={mote.r} fill="#fff3d6" />
          </Svg>
        </Motion>
      ))}

      {/* Les bords de la table restent dans l'ombre. */}
      <Svg width={width} height={height} style={fill}>
        <Defs>
          <RadialGradient id="ft-vignette" cx="0.5" cy="0.45" r="0.75">
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.5} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#ft-vignette)" />
      </Svg>
    </View>
  );
}

/** Zone d'équipe : le grain du feutre, une surpiqûre et une couleur de cartes en filigrane. */
export const FeutreSkin = memo(function FeutreSkin({ width, height, seed, onLight }: SkinProps) {
  const ink = onLight ? '#10261f' : '#ffffff';
  const grain = useMemo(() => speckles({ width, height }, seed, 1 / 700, 30, 220), [width, height, seed]);
  const suit = SUITS[seed % 4];
  const size = Math.min(width, height) * 0.55;
  return (
    <Svg width={width} height={height} style={fill} pointerEvents="none">
      <Defs>
        <LinearGradient id="zf-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff8e6" stopOpacity={onLight ? 0.2 : 0.14} />
          <Stop offset="0.45" stopColor="#fff8e6" stopOpacity={0} />
          <Stop offset="1" stopColor="#06140f" stopOpacity={onLight ? 0.2 : 0.34} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#zf-sheen)" />
      {grain.map((dot, i) => (
        <Circle key={i} cx={dot.x} cy={dot.y} r={0.5 + dot.r * 0.6} fill={i % 2 ? ink : '#000000'} fillOpacity={0.05 + dot.alpha * 0.07} />
      ))}
      <Rect x={8} y={8} width={width - 16} height={height - 16} rx={17} fill="none" stroke={ink} strokeOpacity={0.3} strokeWidth={1.4} strokeDasharray="6 5" />
      {/* En bas à droite, à moitié hors de la zone, loin du nom et du score. */}
      <Path d={SUIT_PATHS[suit]} transform={placeSuit(width - size * 0.28, height - size * 0.22, size, -14)} fill={ink} fillOpacity={0.1} />
    </Svg>
  );
});
