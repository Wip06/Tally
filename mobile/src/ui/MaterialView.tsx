/** Une matière vivante, en fond d'écran ou sur la zone d'un joueur. Voir core/materialShaders.ts. */
import { Canvas, Fill, Shader, Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import {
  makeMutable,
  useAnimatedReaction,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { backSource, zoneSource } from '../core/materialShaders';
import { MATERIALS, type MaterialId } from '../core/materials';
import { useMaterialId } from '../state/material';
import { useActiveMaterial } from './theme';

/** Soixante images par seconde au plus, même sur un écran à 120 Hz. */
const FRAME_MS = 15;
/** Le fond, presque caché par les zones, se contente de moitié moins d'images et de points. */
const BACK_STEP = 0.03;
const BACK_QUALITY = 0.7;
/** Instant de départ : au tout début, les mouvements sont encore alignés. */
const START = 20;
const SPEED = 1.25;

/** Une seule heure pour toutes les zones : elles avancent sur la même image. */
const clock = makeMutable(START);

/** Fait avancer l'heure des matières tant que son écran est visible. Un par écran. */
export function MaterialClock() {
  // Mesure de fluidité pendant l'essai : une matière ne s'essaie qu'en développement.
  const trial = useMaterialId() !== null;
  return useActiveMaterial() ? <Clock meter={trial} /> : null;
}

/** Pour un aperçu : l'heure n'avance que si l'écran ne la fait pas déjà avancer. */
export function PreviewClock() {
  return useActiveMaterial() ? null : <Clock meter={false} />;
}

function Clock({ meter }: { meter: boolean }) {
  const live = useIsFocused();
  const still = useReducedMotion();
  const pending = useSharedValue(0);
  const count = useSharedValue({ frames: 0, ms: 0 });
  const [rate, setRate] = useState<number | null>(null);
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    const ms = timeSincePreviousFrame ?? 0;
    pending.value += Math.min(ms, 100);
    const drawn = pending.value >= FRAME_MS;
    if (drawn) {
      clock.value += (pending.value / 1000) * SPEED;
      pending.value = 0;
    }
    const total = { frames: count.value.frames + (drawn ? 1 : 0), ms: count.value.ms + ms };
    if (total.ms >= 1000) {
      if (meter) scheduleOnRN(setRate, Math.round((total.frames * 1000) / total.ms));
      total.frames = 0;
      total.ms = 0;
    }
    count.value = total;
  }, false);
  useEffect(() => {
    frame.setActive(live && !still);
    return () => frame.setActive(false);
  }, [frame, live, still]);

  if (!meter || rate === null) return null;
  return (
    <View pointerEvents="none" style={styles.meter} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text allowFontScaling={false} style={styles.meterText}>{`${rate} images/s`}</Text>
    </View>
  );
}

/** Dernier point marqué dans une zone. `count` augmente à chaque fois et lance une onde. */
export interface Pulse {
  count: number;
  x: number;
  y: number;
}

const effects = new Map<string, SkRuntimeEffect | null>();
function effectOf(id: MaterialId, kind: 'back' | 'zone'): SkRuntimeEffect | null {
  const key = `${id}-${kind}`;
  if (!effects.has(key)) effects.set(key, Skia.RuntimeEffect.Make(kind === 'back' ? backSource(id) : zoneSource(id)));
  return effects.get(key) ?? null;
}

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

interface SurfaceProps {
  id: MaterialId;
  kind: 'back' | 'zone';
  width: number;
  height: number;
  color?: string;
  seed?: number;
  pulse?: SharedValue<Pulse>;
}

export function MaterialView({ id, kind, width, height, color = '#000000', seed = 0, pulse }: SurfaceProps) {
  const effect = effectOf(id, kind);
  const live = useIsFocused();
  const step = kind === 'back' ? BACK_STEP : 0;
  const quality = MATERIALS[id].quality * (kind === 'back' ? BACK_QUALITY : 1);
  const unit = useWindowDimensions().width * quality;
  const w = width * quality;
  const h = height * quality;
  const tint = useMemo(() => rgb(color), [color]);

  const time = useSharedValue(START);
  useAnimatedReaction(
    () => clock.value,
    now => {
      // Un écran caché derrière un autre ne redessine rien.
      if (live && now - time.value >= step) time.value = now;
    },
  );
  const touch = useSharedValue({ x: 0, y: 0, at: -1 });
  useAnimatedReaction(
    () => pulse?.value.count ?? 0,
    (count, previous) => {
      if (pulse && previous !== null && count !== previous) touch.value = { x: pulse.value.x, y: pulse.value.y, at: clock.value };
    },
  );

  const uniforms = useDerivedValue(() => {
    const { x, y, at } = touch.value;
    const age = at < 0 ? -1 : Math.max(0, time.value - at) / SPEED;
    return {
      size: [w, h],
      unit,
      t: time.value,
      color: tint,
      seed,
      touch: [((x - width / 2) * quality) / unit, ((y - height / 2) * quality) / unit, age > 9 ? -1 : age, 0],
    };
  });

  if (!effect || !width || !height) return null;
  return (
    <View testID={`material-${kind}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Un point de plus : l'arrondi laisserait voir la couleur unie au bord de la zone. */}
      <Canvas style={{ width: w + 1, height: h + 1, transformOrigin: '0% 0%', transform: [{ scale: 1 / quality }] }}>
        <Fill>
          <Shader source={effect} uniforms={uniforms} />
        </Fill>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: { position: 'absolute', bottom: 6, alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 99, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  meterText: { color: '#ffffff', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
