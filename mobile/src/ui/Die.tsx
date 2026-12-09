import { useLayoutEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { normalize, type Vec } from '../core/dice/geometry';
import { getDieKind } from '../core/dice/kinds';
import {
  blankFrame,
  buildModel,
  dieRadius,
  LIGHT_STEP,
  multiply,
  projectDie,
  restingMatrix,
  rotation,
  type DieFrame,
} from '../core/dice/render';
import { prefersDarkText } from '../core/shared';
import { ROLL_MS, type TableDie } from '../state/dice';
import { Icon } from './Icon';
import { t } from '../i18n';
import { usePalette } from './theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Marge du dessin autour de la case, pour la perspective et l'ombre. */
const BLEED = 0.2;
/** Durée d'une boucle de la danse des dés secoués. */
const RATTLE_LOOP_MS = 1200;
/** Teinte du fond sous les polygones : elle ne se devine que sur le bord et dans les jointures. */
const BASE_SHADE = 14;

/** Mouvement d'un dé secoué. Les fréquences sont entières pour que la boucle se referme. */
interface Rattle {
  axis: Vec;
  other: Vec;
  phaseX: number;
  phaseY: number;
  rangeX: number;
  rangeY: number;
}

function rattleOffset(rattle: Rattle, t: number): { x: number; y: number } {
  'worklet';
  return {
    x: Math.sin(t * Math.PI * 4 + rattle.phaseX) * rattle.rangeX,
    y: Math.sin(t * Math.PI * 6 + rattle.phaseY) * rattle.rangeY,
  };
}

const randomAxis = (): Vec => normalize([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 + 0.01]);

interface DieProps {
  die: TableDie;
  size: number;
  result: string;
  /** Centre du dé posé, par rapport au centre du tapis (la caméra est à sa verticale). */
  x: number;
  y: number;
  /** Distance d'où il est lancé, sous sa place. */
  throwFrom: number;
  /** D'autres dés sont sur le tapis : le dessin s'allège pendant le mouvement, pour rester fluide. */
  busy: boolean;
  /** Il roule sans se poser, en se promenant d'autant autour de sa place. */
  shaking: boolean;
  wander: { x: number; y: number };
  onPress: () => void;
  onLongPress: () => void;
}

export function Die({ die, size, result, x, y, throwFrom, busy, shaking, wander, onPress, onLongPress }: DieProps) {
  const p = usePalette();
  const kind = getDieKind(die.kind);
  const model = useMemo(() => buildModel(kind), [kind]);
  const rough = useMemo(() => buildModel(kind, busy ? 'small' : 'coarse'), [kind, busy]);
  const reducedMotion = useReducedMotion();
  const radius = dieRadius(model, size);
  const blank = useMemo(() => blankFrame(model), [model]);

  const progress = useSharedValue(1);
  const resting = useSharedValue(restingMatrix(kind, die.side, die.pose.yaw));
  const toss = useSharedValue<{ axis: Vec; angle: number; x: number; y: number }>({ axis: [1, 0, 0], angle: 0, x: 0, y: 0 });
  // Face mise en avant : aucune tant que le dé n'a pas été lancé.
  const focus = useSharedValue(die.roll > 0 ? model.sideFaces[die.side] : -1);
  const lastRoll = useRef(die.roll);
  const rattling = useSharedValue(false);
  const loop = useSharedValue(0);
  const rattle = useSharedValue<Rattle>({ axis: [1, 0, 0], other: [0, 1, 0], phaseX: 0, phaseY: 0, rangeX: 0, rangeY: 0 });
  // Lu au début de la secousse seulement : un tapis qui change de taille ne doit pas la relancer.
  const range = useRef(wander);
  range.current = wander;

  useLayoutEffect(() => {
    if (!shaking || reducedMotion) return;
    rattle.value = {
      axis: randomAxis(),
      other: randomAxis(),
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      rangeX: range.current.x * (0.6 + Math.random() * 0.4),
      rangeY: range.current.y * (0.6 + Math.random() * 0.4),
    };
    focus.value = -1;
    rattling.value = true;
    loop.value = 0;
    loop.value = withRepeat(withTiming(1, { duration: RATTLE_LOOP_MS, easing: Easing.linear }), -1);
    return () => cancelAnimation(loop);
  }, [shaking, reducedMotion, focus, loop, rattle, rattling]);

  // Placé après l'effet ci-dessus : quand la secousse finit, le dé se pose depuis là où il se trouve.
  useLayoutEffect(() => {
    if (lastRoll.current === die.roll) return;
    lastRoll.current = die.roll;
    resting.value = restingMatrix(kind, die.side, die.pose.yaw);
    focus.value = model.sideFaces[die.side];
    if (reducedMotion) return;
    // Départ (en points d'écran) : là où la secousse l'a laissé, sinon depuis le bas du tapis.
    const shaken = rattling.value;
    const from = shaken
      ? rattleOffset(rattle.value, loop.value)
      : { x: (Math.random() - 0.5) * throwFrom, y: (0.8 + Math.random() * 0.4) * throwFrom };
    rattling.value = false;
    toss.value = {
      // Un dé qui avance roule autour d'un axe couché en travers de sa course, avec un peu d'effet.
      axis: normalize([-from.y || 1, -from.x, (Math.random() - 0.5) * Math.abs(from.y)]),
      angle: -Math.PI * (shaken ? 2 + Math.random() * 2 : 4 + Math.random() * 3),
      x: from.x,
      y: from.y,
    };
    progress.value = 0;
    progress.value = withTiming(1, { duration: ROLL_MS * (0.75 + Math.random() * 0.25), easing: Easing.linear });
  }, [die.roll, die.side, die.pose.yaw, kind, model, reducedMotion, throwFrom, focus, loop, progress, rattle, rattling, resting, toss]);

  // Où en est le dé : décalage par rapport à sa place (en points) et hauteur au-dessus du tapis (0 à 1).
  const motion = useDerivedValue(() => {
    if (rattling.value) {
      const offset = rattleOffset(rattle.value, loop.value);
      return { x: offset.x, y: offset.y, height: 0.5 * Math.abs(Math.sin(loop.value * Math.PI * 7)) };
    }
    const left = (1 - progress.value) ** 3;
    const height = Math.abs(Math.sin(progress.value * Math.PI * 3)) * (1 - progress.value);
    return { x: toss.value.x * left, y: toss.value.y * left, height };
  });

  // La découpe fine et le rendu complet reviennent quand le dé ne bouge presque plus.
  const moving = useDerivedValue(() => rattling.value || progress.value < 0.93);
  const light = useDerivedValue(() => busy && moving.value);

  const frame = useDerivedValue(() => {
    const matrix = rattling.value
      ? multiply(
          multiply(rotation(rattle.value.axis, loop.value * Math.PI * 6), rotation(rattle.value.other, loop.value * Math.PI * 4)),
          resting.value,
        )
      : multiply(rotation(toss.value.axis, toss.value.angle * (1 - progress.value) ** 3), resting.value);
    const clamp = (v: number) => Math.max(-1.8, Math.min(1.8, v));
    return projectDie(moving.value ? rough : model, matrix, size, {
      light: light.value,
      focus: focus.value,
      settle: rattling.value ? 0 : Math.max(0, (progress.value - 0.7) / 0.3),
      x: clamp((x + motion.value.x) / radius),
      y: clamp(-(y + motion.value.y) / radius),
    });
  });

  // Les couches que le rendu allégé ne dessine pas suivent cette image-ci. Tant qu'elle reste vide,
  // Reanimated ne les recalcule même pas.
  const extras = useDerivedValue(() => (light.value ? blank : frame.value));

  // Le dé glisse en rebondissant : vu d'en haut, il grossit quand il quitte le tapis.
  const travel = useAnimatedStyle(() => ({
    transform: [{ translateX: motion.value.x }, { translateY: motion.value.y }, { scale: 1 + 0.3 * motion.value.height }],
  }));

  // L'ombre s'écarte du dé quand il est en l'air.
  const shadow = useAnimatedStyle(() => ({
    transform: [
      { translateX: radius * (0.1 + 0.4 * motion.value.height) },
      { translateY: radius * (0.15 + 0.5 * motion.value.height) },
    ],
  }));

  const canvas = size * (1 + BLEED * 2);
  const viewBox = `${-size * BLEED} ${-size * BLEED} ${canvas} ${canvas}`;
  const half = size / 2;
  // En rendu allégé, l'ombre est un disque immobile : seul son calque se déplace, sans être redessiné.
  const spread = radius * 0.6;
  const disc = `M${half - spread} ${half}a${spread} ${spread} 0 1 0 ${spread * 2} 0a${spread} ${spread} 0 1 0 ${-spread * 2} 0Z`;

  const cast = useAnimatedProps(() => ({ d: light.value ? disc : extras.value.silhouette }));
  const base = useAnimatedProps(() => ({ d: frame.value.silhouette }));
  // Le reflet et le bord adouci de l'ombre, absents du rendu allégé.
  const full = useAnimatedProps(() => ({ d: extras.value.silhouette }));

  // Les marques sont gravées : un liseré décalé accroche l'ombre ou la lumière.
  const groove = prefersDarkText(kind.ink) ? '#000000' : '#ffffff';
  const stroke = size * model.stroke;

  return (
    <Animated.View style={travel}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.diceScreen.die(kind.label, result, die.held)}
        accessibilityHint={t.diceScreen.dieHint}
        accessibilityState={{ selected: die.held }}
        onPress={onPress}
        onLongPress={onLongPress}
        style={[styles.die, { width: size, height: size }, die.held && { borderColor: p.gold }]}
      >
        <Animated.View style={[styles.layer, shadow]} pointerEvents="none">
          <Svg width={canvas} height={canvas} viewBox={viewBox}>
            {/* Un halo plus large sous le cœur de l'ombre en adoucit le bord. */}
            <G transform={`translate(${half} ${half}) scale(1.12) translate(${-half} ${-half})`}>
              <AnimatedPath animatedProps={full} fill="#000000" fillOpacity={0.1} />
            </G>
            <AnimatedPath animatedProps={cast} fill="#000000" fillOpacity={0.24} />
          </Svg>
        </Animated.View>
        <View style={styles.layer} pointerEvents="none">
          <Svg width={canvas} height={canvas} viewBox={viewBox}>
            <Defs>
              <RadialGradient id="gloss" cx="32%" cy="24%" r="80%">
                <Stop offset="0" stopColor="#ffffff" stopOpacity={0.42} />
                <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
              </RadialGradient>
              <ClipPath id="outline">
                <AnimatedPath animatedProps={base} />
              </ClipPath>
            </Defs>
            {/* La matière, découpée selon le contour courbe : le bord reste net même en mouvement. */}
            <G clipPath={model.corners.length ? 'url(#outline)' : undefined}>
              <AnimatedPath animatedProps={base} fill={model.shades[BASE_SHADE]} />
              {model.shades.map((color, index) => (
                <Shade key={index} frame={index % LIGHT_STEP ? extras : frame} light={light} index={index} color={color} />
              ))}
            </G>
            <AnimatedPath animatedProps={full} fill="url(#gloss)" />
            <G y={size * 0.008} x={size * 0.006} opacity={0.4}>
              <Marks frame={extras} ink={groove} tints={model.tints.map(() => groove)} stroke={stroke} />
            </G>
            <Marks frame={frame} ink={kind.ink} tints={model.tints} stroke={stroke} />
          </Svg>
        </View>
        {die.held && (
          <View style={[styles.lock, { backgroundColor: p.gold }]} pointerEvents="none">
            <Icon name="lock" size={14} color={p.dark ? p.inkDark : '#ffffff'} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

interface ShadeProps {
  frame: SharedValue<DieFrame>;
  light: SharedValue<boolean>;
  index: number;
  color: string;
}

/**
 * Tous les polygones d'un même éclairement. Un liseré très fin comble les fentes entre voisins ;
 * plus large, il débordait en dents de scie aux coins et brouillait le contour. En rendu allégé,
 * on s'en passe (il coûte cher à tracer) : le fond placé dessous suffit à masquer les fentes.
 */
function Shade({ frame, light, index, color }: ShadeProps) {
  const props = useAnimatedProps(() => ({ d: frame.value.shades[index], strokeWidth: light.value ? 0 : 0.8 }));
  return <AnimatedPath animatedProps={props} fill={color} stroke={color} strokeLinejoin="round" />;
}

interface MarksProps {
  frame: SharedValue<DieFrame>;
  ink: string;
  tints: string[];
  stroke: number;
}

function Marks({ frame, ink, tints, stroke }: MarksProps) {
  const strokes = useAnimatedProps(() => ({ d: frame.value.strokes }));
  const pips = useAnimatedProps(() => ({ d: frame.value.pips }));
  const asideStrokes = useAnimatedProps(() => ({ d: frame.value.asideStrokes, strokeOpacity: frame.value.asideOpacity }));
  const asidePips = useAnimatedProps(() => ({ d: frame.value.asidePips, fillOpacity: frame.value.asideOpacity }));
  const line = { fill: 'none', stroke: ink, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <>
      <AnimatedPath animatedProps={asideStrokes} {...line} />
      <AnimatedPath animatedProps={asidePips} fill={ink} />
      <AnimatedPath animatedProps={strokes} {...line} />
      <AnimatedPath animatedProps={pips} fill={ink} />
      {tints.map((color, index) => (
        <Tint key={index} frame={frame} index={index} color={color} />
      ))}
    </>
  );
}

/** Points d'une couleur particulière : l'as rouge du d6, les pastilles du dé de couleurs. */
function Tint({ frame, index, color }: { frame: SharedValue<DieFrame>; index: number; color: string }) {
  const front = useAnimatedProps(() => ({ d: frame.value.tints[index] }));
  const aside = useAnimatedProps(() => ({ d: frame.value.asideTints[index], fillOpacity: frame.value.asideOpacity }));
  return (
    <>
      <AnimatedPath animatedProps={aside} fill={color} />
      <AnimatedPath animatedProps={front} fill={color} />
    </>
  );
}

const styles = StyleSheet.create({
  die: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: 20 },
  // Plus grande que la case, elle déborde également de chaque côté.
  layer: { position: 'absolute' },
  lock: { position: 'absolute', top: 2, right: 2, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
