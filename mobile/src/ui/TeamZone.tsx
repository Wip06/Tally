import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { t } from '../i18n';
import { pointLabel, prefersDarkText, type ScoreMode, type Team } from '../core/shared';
import { MATERIALS } from '../core/materials';
import { Icon } from './Icon';
import { MaterialView, type Pulse } from './MaterialView';
import { seedOf } from './scenes/random';
import { ZoneSkin } from './scenes/skins';
import { RADIUS, useActiveMaterial, usePalette } from './theme';

/** Distance de glissement vers le bas qui retire un point. */
const SWIPE_DISTANCE = 40;
/** Glissement vers la gauche qui propose de supprimer l'équipe (au plus 40 % de la zone). */
const DELETE_DISTANCE = 110;

export interface TeamZoneProps {
  team: Team;
  mode: ScoreMode;
  /** `tile` : grande zone. `row` : ligne compacte d'une liste défilante (5 équipes et plus). */
  variant: 'tile' | 'row';
  isLeader: boolean;
  isWinner: boolean;
  isServing: boolean;
  /** Tennis : meilleurs points des adversaires, pour l'affichage 40 / AD. */
  otherPoints: number;
  /** Points ajoutés ou retirés à chaque geste. */
  step: number;
  /** Face à face : la zone est retournée vers la personne assise en face. */
  flipped: boolean;
  onPress: () => void;
  onMinus: () => void;
  onEdit: () => void;
  onServe: () => void;
  onDelete: () => void;
}

export function TeamZone(props: TeamZoneProps) {
  const { team, mode, variant, isLeader, isWinner, isServing, otherPoints, step, flipped } = props;
  const { onPress, onMinus, onEdit, onServe, onDelete } = props;
  const p = usePalette();
  const tile = variant === 'tile';
  const tennis = mode === 'tennis';
  const canRemove = mode !== 'manual';

  const materialId = useActiveMaterial();
  const material = materialId && MATERIALS[materialId];
  const dark = material ? !material.palette.dark : prefersDarkText(team.color);
  const ink = material?.ink ?? (dark ? p.inkDark : '#ffffff');
  const veil = dark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.22)';

  const value = tennis ? pointLabel(team.points, otherPoints) : String(team.score);
  const detail = tennis ? `${t.count.sets(team.score)} · ${t.count.games(team.games)}` : null;

  // La taille du score suit celle de la zone.
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  const fontSize = tile ? Math.max(40, Math.min(size.height * 0.42, size.width * 0.4, 150)) : 40;

  // Le score « rebondit » quand il change.
  const scale = useSharedValue(1);
  const drag = useSharedValue(0);
  const previousValue = useRef(value);
  // La matière réagit à l'endroit du doigt, ou au centre quand le score change autrement.
  const pulse = useSharedValue<Pulse>({ count: 0, x: 0, y: 0 });
  const pulses = useRef(0);
  const tapped = useRef(false);
  const startPulse = (x: number, y: number) => {
    if (!materialId) return;
    pulses.current += 1;
    pulse.value = { count: pulses.current, x, y };
  };
  useEffect(() => {
    if (previousValue.current === value) return;
    previousValue.current = value;
    // Un toucher a déjà lancé son onde, sans attendre le nouveau score.
    if (!tapped.current) startPulse(size.width / 2, size.height / 2);
    tapped.current = false;
    scale.value = withSequence(withTiming(1.12, { duration: 80 }), withTiming(1, { duration: 110 }));
    // La taille et la matière ne relancent pas l'effet : seul un nouveau score compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, scale]);
  const valueStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drag.value }, { scale: scale.value }],
  }));

  const tap = useTapGesture({
    testID: `tap-${team.id}`,
    runOnJS: true,
    maxDistance: 14,
    maxDuration: 1000,
    onDeactivate: event => {
      if (event.canceled) return;
      if (mode !== 'manual') {
        tapped.current = true;
        startPulse(event.x, event.y);
      }
      onPress();
    },
  });
  const swipeDown = usePanGesture({
    testID: `swipe-${team.id}`,
    runOnJS: true,
    // En liste, le glissement vertical sert au défilement : on corrige avec le bouton −1.
    enabled: tile && canRemove,
    // La translation est mesurée sur l'écran : pour une zone retournée, « vers le bas » est vers le haut.
    activeOffsetY: flipped ? -18 : 18,
    failOffsetX: [-40, 40],
    onUpdate: event => {
      const down = flipped ? -event.translationY : event.translationY;
      drag.value = Math.max(0, Math.min(down * 0.5, 36));
    },
    onDeactivate: event => {
      const down = flipped ? -event.translationY : event.translationY;
      if (!event.canceled && down > SWIPE_DISTANCE) onMinus();
    },
    onFinalize: () => {
      drag.value = withSpring(0);
    },
  });
  // Glisser de côté découvre la suppression. Le seuil est franc, pour ne rien effacer par mégarde.
  const slide = useSharedValue(0);
  const deleteDistance = Math.min(DELETE_DISTANCE, size.width * 0.4 || DELETE_DISTANCE);
  const leftward = (translationX: number) => Math.max(0, flipped ? translationX : -translationX);
  const swipeLeft = usePanGesture({
    testID: `delete-${team.id}`,
    runOnJS: true,
    activeOffsetX: flipped ? 28 : -28,
    failOffsetY: [-24, 24],
    onUpdate: event => {
      slide.value = -leftward(event.translationX);
    },
    onDeactivate: event => {
      if (!event.canceled && leftward(event.translationX) > deleteDistance) onDelete();
    },
    onFinalize: () => {
      slide.value = withSpring(0, { overshootClamping: true });
    },
  });
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));
  // Invisible au repos : rien ne doit dépasser des coins quand on touche simplement la zone.
  const revealStyle = useAnimatedStyle(() => ({ opacity: slide.value < 0 ? 1 : 0 }));
  const gesture = useCompetingGestures(swipeLeft, swipeDown, tap);

  const badge = isWinner ? t.zone.winner : isLeader ? t.zone.leader : null;

  const nameChip = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.zone.edit(team.name)}
      onPress={onEdit}
      hitSlop={8}
      style={[styles.chip, { backgroundColor: veil }]}
    >
      <Text style={[styles.chipText, { color: ink }]} numberOfLines={1}>
        {team.name || t.defaults.unnamed}
      </Text>
      <Icon name="pencil" size={13} color={ink} />
    </Pressable>
  );

  const badgeView = badge && (
    <View style={[styles.badge, { backgroundColor: p.surface }]} pointerEvents="none">
      <Icon name="crown" size={13} color={p.textStrong} />
      <Text style={[styles.badgeText, { color: p.textStrong }]}>{badge}</Text>
    </View>
  );

  // Enveloppé dans une View : un toucher sur ce texte doit atteindre la zone et marquer le point.
  const detailView = detail && (
    <View pointerEvents="none">
      <Text style={[styles.detail, { color: ink }]}>{detail}</Text>
    </View>
  );

  const serveButton = tennis && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.zone.serving(team.name)}
      accessibilityState={{ selected: isServing }}
      onPress={onServe}
      hitSlop={8}
      style={[styles.serve, { borderColor: ink }, isServing && { backgroundColor: ink }]}
    >
      <Text style={[styles.serveText, { color: isServing ? team.color : ink }]}>
        {isServing ? `● ${t.zone.serve}` : t.zone.serve}
      </Text>
    </Pressable>
  );

  return (
    <View
      testID={`zone-${team.id}`}
      style={[tile ? styles.tileFrame : styles.rowFrame, { borderColor: isWinner ? p.gold : 'transparent' }, flipped && styles.flipped]}
    >
      <Animated.View style={[styles.deleteLayer, { backgroundColor: p.danger }, revealStyle]} pointerEvents="none">
        <Icon name="trash" color={p.dangerContrast} />
        <Text style={[styles.deleteText, { color: p.dangerContrast }]}>{t.common.delete}</Text>
      </Animated.View>
      <Animated.View style={[styles.zone, { backgroundColor: team.color }, slideStyle]} onLayout={onLayout}>
        {materialId ? (
          <MaterialView id={materialId} kind="zone" {...size} color={team.color} seed={(seedOf(team.id) % 97) / 7} pulse={pulse} />
        ) : (
          <ZoneSkin width={size.width} height={size.height} teamId={team.id} onLight={dark} />
        )}
        <GestureDetector gesture={gesture}>
          <View
            accessible
            accessibilityRole="button"
            accessibilityLabel={[team.name, value, detail].filter(Boolean).join(', ')}
            accessibilityHint={mode === 'manual' ? t.zone.opensPad : t.zone.adds(step)}
            accessibilityActions={[
              { name: 'activate' },
              ...(canRemove ? [{ name: 'decrement', label: t.zone.removes(step) }] : []),
              { name: 'delete', label: t.confirmDelete.teamTitle },
            ]}
            onAccessibilityAction={event => {
              const { actionName } = event.nativeEvent;
              if (actionName === 'decrement') onMinus();
              else if (actionName === 'delete') onDelete();
              else onPress();
            }}
            style={[StyleSheet.absoluteFill, tile ? styles.tileValue : styles.rowValue, !tile && canRemove && styles.rowValueWithMinus]}
          >
            <Animated.Text
              style={[
                styles.value,
                { color: ink, fontSize },
                material && { ...material.font, textShadowColor: material.halo, textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
                valueStyle,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {value}
            </Animated.Text>
          </View>
        </GestureDetector>

        {tile ? (
          <View style={styles.tileOverlay} pointerEvents="box-none">
            <View style={styles.tileTop} pointerEvents="box-none">
              {nameChip}
              {badgeView}
            </View>
            {tennis && (
              <View style={styles.tileBottom} pointerEvents="box-none">
                {detailView}
                {serveButton}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.rowOverlay} pointerEvents="box-none">
            <View style={styles.rowInfo} pointerEvents="box-none">
              {nameChip}
              <View style={styles.rowMeta} pointerEvents="box-none">
                {badgeView}
                {detailView}
                {serveButton}
              </View>
            </View>
            {canRemove && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.zone.removesFrom(step, team.name)}
                onPress={onMinus}
                style={[styles.minus, { backgroundColor: veil }]}
              >
                <Text style={[styles.minusText, { color: ink }]}>−{step}</Text>
              </Pressable>
            )}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tileFrame: { flex: 1, borderWidth: 4, borderRadius: RADIUS.lg + 4 },
  rowFrame: { height: 116, borderWidth: 4, borderRadius: RADIUS.lg + 4 },
  zone: { flex: 1, borderRadius: RADIUS.lg, overflow: 'hidden' },
  flipped: { transform: [{ rotate: '180deg' }] },
  deleteLayer: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS.lg,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 20,
    gap: 4,
  },
  deleteText: { fontSize: 13, fontWeight: '800' },
  tileValue: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  rowValue: { alignItems: 'flex-end', justifyContent: 'center', paddingRight: 18, paddingLeft: '50%' },
  rowValueWithMinus: { paddingRight: 80 },
  value: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  tileOverlay: { flex: 1, justifyContent: 'space-between', padding: 10 },
  tileTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 },
  tileBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  rowOverlay: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10 },
  rowInfo: { maxWidth: '55%', gap: 8, alignItems: 'flex-start' },
  rowMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  chipText: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  detail: { fontSize: 14, fontWeight: '700' },
  serve: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  serveText: { fontSize: 13, fontWeight: '700' },
  minus: { width: 56, height: 56, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  minusText: { fontSize: 18, fontWeight: '800' },
});
