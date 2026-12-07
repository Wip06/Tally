import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BANNER_TIMEOUT_MS, CONFETTI_COUNT, getTheme } from '../core/shared';
import { useAppData } from '../state/appData';
import { getPrefs } from '../state/prefs';
import { haptic } from './haptics';
import { RADIUS, usePalette } from './theme';

interface CelebrationProps {
  message: string;
  /** Faux pour une simple annonce (tirage au sort). */
  confetti?: boolean;
  onDone: () => void;
}

/** Bannière et confettis ; `onDone` est appelé quand tout a disparu. */
export function Celebration({ message, confetti = true, onDone }: CelebrationProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const colors = getTheme(useAppData().themeId).teamColors;
  const reducedMotion = useReducedMotion();

  const [pieces] = useState(() =>
    Array.from({ length: !confetti || reducedMotion || !getPrefs().confetti ? 0 : CONFETTI_COUNT }, (_, id) => ({
      id,
      left: Math.random() * width,
      color: colors[Math.floor(Math.random() * colors.length)],
      duration: 2000 + Math.random() * 1500,
      delay: Math.random() * 300,
    })),
  );

  useEffect(() => {
    haptic.success();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(onDone, BANNER_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [onDone]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map(({ id, ...piece }) => (
        <Confetti key={id} {...piece} fall={height + 40} />
      ))}
      <Animated.View
        entering={FadeInUp.duration(300)}
        accessibilityRole="alert"
        style={[styles.banner, { top: insets.top + 12, backgroundColor: p.surface, borderColor: p.gold }]}
      >
        <Text style={[styles.message, { color: p.textStrong }]}>{message}</Text>
      </Animated.View>
    </View>
  );
}

interface ConfettiProps {
  left: number;
  color: string;
  duration: number;
  delay: number;
  fall: number;
}

function Confetti({ left, color, duration, delay, fall }: ConfettiProps) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration, easing: Easing.linear }));
  }, [progress, delay, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.9 - progress.value * 0.5,
    transform: [{ translateY: progress.value * fall }, { rotate: `${progress.value * 540}deg` }],
  }));

  return <Animated.View style={[styles.piece, { left, backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
  },
  message: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  piece: { position: 'absolute', top: -20, width: 9, height: 14 },
});
