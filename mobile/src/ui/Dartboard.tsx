import { memo, useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { dartAt, ringPath, RINGS, SECTORS, type DartHit } from '../core/darts';
import { t } from '../i18n';
import { haptic } from './haptics';

/** Couleurs d'une vraie cible, les mêmes dans tous les thèmes. */
const COLORS = { black: '#1d1d22', cream: '#f0e2c4', red: '#d23b3b', green: '#1f8a55', frame: '#101014', number: '#ffffff' };
/** Demi-largeur du dessin : la cible (rayon 1) et la couronne des numéros. */
const EXTENT = 1.2;

export interface Dart extends DartHit {
  x: number;
  y: number;
}

/** Fond de la cible : ne change jamais, donc redessiné une seule fois. */
const Board = memo(function Board() {
  return (
    <>
      <Circle r={EXTENT} fill={COLORS.frame} />
      {SECTORS.map((value, i) => {
        const single = i % 2 ? COLORS.cream : COLORS.black;
        const bonus = i % 2 ? COLORS.green : COLORS.red;
        const angle = (i / SECTORS.length) * 2 * Math.PI;
        return (
          <G key={value}>
            <Path d={ringPath([RINGS.outerBull, RINGS.edge], i)} fill={single} />
            <Path d={ringPath([RINGS.tripleIn, RINGS.tripleOut], i)} fill={bonus} />
            <Path d={ringPath([RINGS.doubleIn, RINGS.edge], i)} fill={bonus} />
            <SvgText
              x={1.1 * Math.sin(angle)}
              y={-1.1 * Math.cos(angle) + 0.045}
              fontSize={0.125}
              fontWeight="700"
              textAnchor="middle"
              fill={COLORS.number}
            >
              {value}
            </SvgText>
          </G>
        );
      })}
      <Circle r={RINGS.outerBull} fill={COLORS.green} />
      <Circle r={RINGS.bull} fill={COLORS.red} />
    </>
  );
});

interface DartboardProps {
  size: number;
  darts: readonly Dart[];
  /** Faux quand les trois fléchettes sont lancées. */
  enabled: boolean;
  onDart: (dart: Dart) => void;
}

/**
 * On pose le doigt, la zone visée s'allume et s'annonce ; on peut glisser pour ajuster,
 * et la fléchette se plante quand on relève le doigt.
 */
export function Dartboard({ size, darts, enabled, onDart }: DartboardProps) {
  const [aim, setAim] = useState<Dart | null>(null);

  const read = ({ nativeEvent }: GestureResponderEvent): Dart => {
    const x = (nativeEvent.locationX / size - 0.5) * 2 * EXTENT;
    const y = (nativeEvent.locationY / size - 0.5) * 2 * EXTENT;
    return { ...dartAt(x, y), x, y };
  };
  const track = (event: GestureResponderEvent) => {
    const next = read(event);
    if (aim && aim.label !== next.label) haptic.key();
    setAim(next);
  };

  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      <Svg width={size} height={size} viewBox={`${-EXTENT} ${-EXTENT} ${2 * EXTENT} ${2 * EXTENT}`} opacity={enabled ? 1 : 0.55}>
        <Board />
        {aim?.ring && <Path d={ringPath(aim.ring, aim.sector)} fill="#ffd84d" fillRule="evenodd" />}
        {darts.map((dart, i) => (
          <G key={i}>
            <Circle cx={dart.x} cy={dart.y} r={0.06} fill="#ffffff" stroke={COLORS.frame} strokeWidth={0.02} />
            <SvgText x={dart.x} y={dart.y + 0.03} fontSize={0.085} fontWeight="800" textAnchor="middle" fill={COLORS.frame}>
              {i + 1}
            </SvgText>
          </G>
        ))}
      </Svg>
      {/* Par-dessus le dessin : les coordonnées du toucher sont ainsi toujours celles de la cible entière. */}
      <View
        testID="dartboard"
        accessible
        accessibilityLabel={t.darts.board}
        accessibilityHint={t.darts.boardHint}
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => enabled}
        onResponderTerminationRequest={() => false}
        onResponderGrant={track}
        onResponderMove={track}
        onResponderTerminate={() => setAim(null)}
        onResponderRelease={event => {
          setAim(null);
          haptic.point();
          onDart(read(event));
        }}
      />
      {/* Au-dessus du doigt, qui cache la zone visée. */}
      {aim && (
        <View
          pointerEvents="none"
          style={[styles.aim, { left: Math.min(Math.max(((aim.x / EXTENT + 1) / 2) * size - 50, 0), size - 100), top: ((aim.y / EXTENT + 1) / 2) * size - 92 }]}
        >
          <Text style={styles.aimText}>{aim.label === String(aim.points) ? aim.label : `${aim.label} · ${aim.points}`}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  aim: { position: 'absolute', width: 100, paddingVertical: 6, borderRadius: 12, alignItems: 'center', backgroundColor: '#ffd84d' },
  aimText: { fontSize: 20, fontWeight: '800', color: COLORS.frame, fontVariant: ['tabular-nums'] },
});
