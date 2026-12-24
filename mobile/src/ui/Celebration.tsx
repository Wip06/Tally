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
import { t } from '../i18n';
import { useAppData } from '../state/appData';
import { getPrefs } from '../state/prefs';
import { Button } from './Button';
import { haptic } from './haptics';
import { RADIUS, usePalette } from './theme';

/** Laisse le temps de toucher « Partager ». */
const SHARE_TIMEOUT_MS = 7000;

interface CelebrationProps {
  message: string;
  /** Faux pour une simple annonce (tirage au sort). */
  confetti?: boolean;
  /** Propose de partager le résultat. */
  onShare?: () => void;
  onDone: () => void;
}

/** Bannière et confettis ; `onDone` est appelé quand tout a disparu. */
export function Celebration({ message, confetti = true, onShare, onDone }: CelebrationProps) {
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

  const duration = onShare ? SHARE_TIMEOUT_MS : BANNER_TIMEOUT_MS;
  useEffect(() => {
    const timeout = setTimeout(onDone, duration);
    return () => clearTimeout(timeout);
  }, [onDone, duration]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={onShare ? 'box-none' : 'none'}>
      {pieces.map(({ id, ...piece }) => (
        <Confetti key={id} {...piece} fall={height + 40} />
      ))}
      <Animated.View
        entering={FadeInUp.duration(300)}
        accessibilityRole={onShare ? undefined : 'alert'}
        style={[styles.banner, { top: insets.top + 12, backgroundColor: p.surface, borderColor: p.gold }]}
      >
        <Text accessibilityRole={onShare ? 'alert' : undefined} style={[styles.message, onShare && styles.beside, { color: p.textStrong }]}>
          {message}
        </Text>
        {onShare && <Button label={t.share.action} icon="share" onPress={onShare} />}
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

  return <Animated.View pointerEvents="none" style={[styles.piece, { left, backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
  },
  message: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  beside: { flex: 1, textAlign: 'left' },
  piece: { position: 'absolute', top: -20, width: 9, height: 14 },
});
