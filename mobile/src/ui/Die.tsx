import { useLayoutEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Canvas, createPicture, Picture } from '@shopify/react-native-skia';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { normalize, type Vec } from '../core/dice/geometry';
import { getDieKind } from '../core/dice/kinds';
import { paintDie, type DieLook } from '../core/dice/paint';
import { buildModel, dieRadius, multiply, projectDie, restingMatrix, rotation } from '../core/dice/render';
import { prefersDarkText } from '../core/shared';
import { ROLL_MS, type TableDie } from '../state/dice';
import { Icon } from './Icon';
import { t } from '../i18n';
import { usePalette } from './theme';

/**
 * Marges du dessin autour de la case : le dé déborde un peu quand il approche de l'œil, et son ombre
 * part vers le bas à droite.
 */
const LEAD = 0.28;
const TRAIL = 0.55;
/** Durée d'une boucle de la danse des dés secoués. */
const RATTLE_LOOP_MS = 1200;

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
  /** Il roule sans se poser, en se promenant d'autant autour de sa place. */
  shaking: boolean;
  wander: { x: number; y: number };
  onPress: () => void;
  onLongPress: () => void;
}

export function Die({ die, size, result, x, y, throwFrom, shaking, wander, onPress, onLongPress }: DieProps) {
  const p = usePalette();
  const kind = getDieKind(die.kind);
  const model = useMemo(() => buildModel(kind), [kind]);
  const rough = useMemo(() => buildModel(kind, 'coarse'), [kind]);
  const reducedMotion = useReducedMotion();
  const radius = dieRadius(model, size);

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

  const frame = useDerivedValue(() => {
    const matrix = rattling.value
      ? multiply(
          multiply(rotation(rattle.value.axis, loop.value * Math.PI * 6), rotation(rattle.value.other, loop.value * Math.PI * 4)),
          resting.value,
        )
      : multiply(rotation(toss.value.axis, toss.value.angle * (1 - progress.value) ** 3), resting.value);
    const clamp = (v: number) => Math.max(-1.8, Math.min(1.8, v));
    return projectDie(moving.value ? rough : model, matrix, size, {
      focus: focus.value,
      settle: rattling.value ? 0 : Math.max(0, (progress.value - 0.7) / 0.3),
      x: clamp((x + motion.value.x) / radius),
      y: clamp(-(y + motion.value.y) / radius),
    });
  });

  // Le dé glisse en rebondissant. Sa hauteur, elle, se dessine (voir `paintDie`).
  const travel = useAnimatedStyle(() => ({
    transform: [{ translateX: motion.value.x }, { translateY: motion.value.y }],
  }));

  const canvas = size * (1 + LEAD + TRAIL);
  const look = useMemo<DieLook>(
    () => ({
      size,
      lead: size * LEAD,
      ink: kind.ink,
      // Les marques sont gravées : un liseré décalé accroche l'ombre ou la lumière.
      groove: prefersDarkText(kind.ink) ? '#000000' : '#ffffff',
      tints: model.tints,
      stroke: size * model.stroke,
      gloss: { x: size / 2 - radius * 0.34, y: size / 2 - radius * 0.5, r: radius * 1.5 },
    }),
    [size, kind, model, radius],
  );

  const picture = useDerivedValue(() => {
    const height = motion.value.height;
    return createPicture(
      painter =>
        paintDie(painter, frame.value, look, {
          scale: 1 + 0.3 * height,
          dx: radius * (0.08 + 0.4 * height),
          dy: radius * (0.12 + 0.5 * height),
          blur: radius * (0.045 + 0.08 * height),
          shade: 0.34 - 0.12 * height,
        }),
      { width: canvas, height: canvas },
    );
  });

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
        <View style={[styles.layer, { left: -size * LEAD, top: -size * LEAD }]} pointerEvents="none">
          <Canvas style={{ width: canvas, height: canvas }}>
            <Picture picture={picture} />
          </Canvas>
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

const styles = StyleSheet.create({
  die: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: 20 },
  // Plus grande que la case, elle déborde de chaque côté.
  layer: { position: 'absolute' },
  lock: { position: 'absolute', top: 2, right: 2, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
