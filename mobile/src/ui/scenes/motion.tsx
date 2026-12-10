/**
 * Mouvement des scènes animées. Tout passe par l'opacité et les transformations d'une vue :
 * le dessin SVG, lui, n'est calculé qu'une fois.
 */
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** Vrai quand les scènes peuvent bouger : écran visible, et pas de demande d'animations réduites. */
export const SceneMotion = createContext(false);

/** Valeurs successives, réparties à égale distance sur un tour. */
type Keyframes = readonly number[];

interface MotionProps {
  children: ReactNode;
  /** Position et taille de la vue. */
  style?: ViewStyle;
  opacity?: Keyframes;
  x?: Keyframes;
  y?: Keyframes;
  /** En degrés. */
  rotate?: Keyframes;
  scale?: Keyframes;
  /** Étirement horizontal seul : un battement d'ailes, une feuille qui tourne sur elle-même. */
  scaleX?: Keyframes;
  /** Durée d'un tour, en millisecondes. */
  duration: number;
  /** Décalage au départ, pour que les éléments ne battent pas ensemble. */
  delay?: number;
  /**
   * `pingpong` : va et vient, sans à-coup (par défaut).
   * `restart` : repart du début à chaque tour, après `pause`. Un dessin qui se répète à l'identique
   * dans la distance parcourue ne laisse alors voir aucune coupure.
   */
  mode?: 'pingpong' | 'restart';
  pause?: number;
  /** Vitesse constante, pour les déplacements qui se répètent. */
  linear?: boolean;
}

export function Motion({
  children,
  style,
  opacity,
  x,
  y,
  rotate,
  scale,
  scaleX,
  duration,
  delay = 0,
  mode = 'pingpong',
  pause = 0,
  linear = false,
}: MotionProps) {
  const live = useContext(SceneMotion);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!live) {
      // Image fixe : on s'arrête sur la première valeur.
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    const easing = linear ? Easing.linear : Easing.inOut(Easing.sin);
    progress.value = 0;
    progress.value = withDelay(
      delay,
      mode === 'restart'
        ? withRepeat(withSequence(withTiming(0, { duration: 0 }), withDelay(pause, withTiming(1, { duration, easing }))), -1)
        : withRepeat(withTiming(1, { duration, easing }), -1, true),
    );
    return () => cancelAnimation(progress);
  }, [live, duration, delay, mode, pause, linear, progress]);

  const animated = useAnimatedStyle(() => {
    const at = (keys: Keyframes) =>
      interpolate(progress.value, keys.map((_, i) => i / (keys.length - 1)), keys as number[]);
    const transform: Record<string, number | string>[] = [];
    if (x) transform.push({ translateX: at(x) });
    if (y) transform.push({ translateY: at(y) });
    if (rotate) transform.push({ rotate: `${at(rotate)}deg` });
    if (scale) transform.push({ scale: at(scale) });
    if (scaleX) transform.push({ scaleX: at(scaleX) });
    return opacity ? { opacity: at(opacity), transform } : { transform };
  });

  return (
    <Animated.View pointerEvents="none" style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
