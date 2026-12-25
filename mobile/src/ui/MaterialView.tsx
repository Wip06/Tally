/** Une matière vivante, en fond d'écran ou sur la zone d'un joueur. Voir core/materialShaders.ts. */
import { Canvas, Fill, Shader, Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  makeMutable,
  useAnimatedReaction,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { backSource, zoneSource } from '../core/materialShaders';
import { MATERIALS, type MaterialId } from '../core/materials';
import { usePrefs } from '../state/prefs';
import { useActiveMaterial } from './theme';

/** Soixante images par seconde au plus, même sur un écran à 120 Hz. */
const FRAME_MS = 15;
/** Le fond, presque caché par les zones, et les cartes de l'accueil, sous un voile, se contentent de moitié moins d'images et de points. */
const BACK_STEP = 0.03;
const BACK_QUALITY = 0.7;
/** Instant de départ : au tout début, les mouvements sont encore alignés. */
const START = 20;
const SPEED = 1.25;

/** Une seule heure pour toutes les zones : elles avancent sur la même image. */
const clock = makeMutable(START);

/** Rien ne bouge si les effets sont éteints, ou si le téléphone demande moins d'animations. */
function useMoving(): boolean {
  const { effects } = usePrefs();
  const reduced = useReducedMotion();
  return effects && !reduced;
}

/** Fait avancer l'heure des matières tant que son écran est visible. Un par écran. */
export function MaterialClock() {
  return useActiveMaterial() ? <Clock /> : null;
}

/** Pour un aperçu : l'heure n'avance que si l'écran ne la fait pas déjà avancer. */
export function PreviewClock() {
  return useActiveMaterial() ? null : <Clock />;
}

function Clock() {
  const live = useIsFocused();
  const moving = useMoving();
  const pending = useSharedValue(0);
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    pending.value += Math.min(timeSincePreviousFrame ?? 0, 100);
    if (pending.value < FRAME_MS) return;
    clock.value += (pending.value / 1000) * SPEED;
    pending.value = 0;
  }, false);
  useEffect(() => {
    frame.setActive(live && moving);
    return () => frame.setActive(false);
  }, [frame, live, moving]);
  return null;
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
  /** Dessin économe, pour une surface en partie cachée. */
  calm?: boolean;
}

export function MaterialView({ id, kind, calm = kind === 'back', width, height, color = '#000000', seed = 0, pulse }: SurfaceProps) {
  const effect = effectOf(id, kind);
  const live = useIsFocused();
  const moving = useMoving();
  const step = calm ? BACK_STEP : 0;
  const quality = MATERIALS[id].quality * (calm ? BACK_QUALITY : 1);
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
    // Sans mouvement, un effet resterait figé sur sa première image.
    const age = at < 0 || !moving ? -1 : Math.max(0, time.value - at) / SPEED;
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
