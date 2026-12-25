/**
 * La matière du thème dans une carte de l'accueil, sous un voile qui garde les textes lisibles.
 * Le voile s'éclaircit sous le doigt, pour laisser voir l'effet.
 */
import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { MaterialView, type Pulse } from './MaterialView';
import { seedOf } from './random';
import { RADIUS, useActiveMaterial, usePalette } from './theme';

const VEIL = 0.7;
const VEIL_PRESSED = 0.25;

export interface CardTouch {
  pulse: SharedValue<Pulse>;
  veil: SharedValue<number>;
}

/** À brancher sur la carte : `onPressIn` lance l'effet du thème à l'endroit du doigt. */
export function useCardTouch() {
  const pulse = useSharedValue<Pulse>({ count: 0, x: 0, y: 0 });
  const veil = useSharedValue(VEIL);
  const count = useRef(0);
  return {
    touch: { pulse, veil } satisfies CardTouch,
    onPressIn: ({ nativeEvent }: GestureResponderEvent) => {
      count.current += 1;
      pulse.value = { count: count.current, x: nativeEvent.locationX, y: nativeEvent.locationY };
      veil.value = withTiming(VEIL_PRESSED, { duration: 90 });
    },
    onPressOut: () => {
      veil.value = withTiming(VEIL, { duration: 900 });
    },
  };
}

export function CardMaterial({ id, color, touch }: { id: string; color: string; touch: CardTouch }) {
  const p = usePalette();
  const material = useActiveMaterial();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { veil, pulse } = touch;
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  if (!material) return null;
  return (
    <View
      testID="card-material"
      pointerEvents="none"
      style={styles.clip}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
    >
      <MaterialView id={material} kind="zone" calm {...size} color={color} seed={(seedOf(id) % 97) / 7} pulse={pulse} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: p.surface }, veilStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: RADIUS.md - 1 },
});
