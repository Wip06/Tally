import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse, Rect } from 'react-native-svg';

import { plural } from '../core/history';
import { lowestWins } from '../core/options';
import { DEFAULT_TIMER_MINUTES, type Counter, type ScoreMode } from '../core/shared';
import { removeCounter, useAppData } from '../state/appData';
import { Button, IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { NewCounterSheet } from '../ui/NewCounterSheet';
import { Screen } from '../ui/Screen';
import { formatClock } from '../ui/TimerPanel';
import { RADIUS, usePalette } from '../ui/theme';

const MODE_BADGES: Record<ScoreMode, string> = { tap: 'Clic', manual: 'Libre', tennis: 'Raquette' };

export default function HomeScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { counters } = useAppData();
  const [creating, setCreating] = useState(false);

  const open = (counterId: string) => router.push({ pathname: '/counter/[id]', params: { id: counterId } });

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={[styles.title, { color: p.textStrong }]}>
            Tally
          </Text>
          <Text style={[styles.tagline, { color: p.textMuted }]}>
            {counters.length ? plural(counters.length, 'compteur') : 'Le score de tes équipes, sans prise de tête.'}
          </Text>
        </View>
        <Button label="Dés" icon="dice" variant="secondary" onPress={() => router.push('/dice')} />
        <IconButton icon="gear" label="Réglages de l'app" onPress={() => router.push('/settings')} />
      </View>

      <FlatList
        data={counters}
        keyExtractor={counter => counter.id}
        renderItem={({ item }) => <CounterRow counter={item} onOpen={() => open(item.id)} />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        ListEmptyComponent={<EmptyState onCreate={() => setCreating(true)} />}
      />

      {counters.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nouveau compteur"
          onPress={() => setCreating(true)}
          style={({ pressed }) => [
            styles.fab,
            { bottom: insets.bottom + 20, backgroundColor: p.primary },
            pressed && styles.pressed,
          ]}
        >
          <Icon name="plus" size={30} color={p.primaryContrast} />
        </Pressable>
      )}

      <NewCounterSheet
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={counterId => {
          setCreating(false);
          open(counterId);
        }}
      />
    </Screen>
  );
}

/** Une ligne de la liste ; la glisser vers la gauche propose la suppression. */
function CounterRow({ counter, onOpen }: { counter: Counter; onOpen: () => void }) {
  const p = usePalette();
  const timer = counter.type === 'timer';
  const lowest = lowestWins(counter);
  const sorted = [...counter.teams].sort((a, b) => (lowest ? a.score - b.score : b.score - a.score));
  const top = sorted[0];
  // Personne n'est « devant » tant que la partie n'a pas départagé les équipes.
  const started = !!top && (lowest ? sorted.some(team => team.score !== top.score) : top.score > 0);

  const confirmDelete = (onCancel?: () => void) => {
    Alert.alert(
      timer ? 'Supprimer le minuteur' : 'Supprimer le compteur',
      timer ? `Supprimer le minuteur "${counter.name}" ?` : `Supprimer le compteur "${counter.name}" et toutes ses équipes ?`,
      [
        { text: 'Annuler', style: 'cancel', onPress: onCancel },
        { text: 'Supprimer', style: 'destructive', onPress: () => removeCounter(counter.id) },
      ],
    );
  };

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={(progress, _translation, swipeable) => (
        <DeleteAction progress={progress} name={counter.name} onPress={() => confirmDelete(swipeable.close)} />
      )}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityActions={[{ name: 'delete', label: 'Supprimer' }]}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'delete') confirmDelete();
        }}
        onPress={onOpen}
        // La ligne reste opaque quand on l'appuie : le bouton de suppression est juste dessous.
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? p.bg2 : p.surface,
            borderColor: p.border,
            borderLeftColor: (!timer && top?.color) || p.primary,
          },
        ]}
      >
        <View style={styles.rowHeader}>
          <Text style={[styles.rowTitle, { color: p.textStrong }]} numberOfLines={1}>
            {counter.name}
          </Text>
          <Text style={[styles.badge, { color: p.textMuted, backgroundColor: p.bg1 }]}>
            {timer ? 'Minuteur' : MODE_BADGES[counter.mode]}
          </Text>
        </View>
        {counter.type === 'timer' ? (
          <Text style={[styles.duration, { color: p.text }]}>
            {formatClock((counter.durationMinutes || DEFAULT_TIMER_MINUTES) * 60)}
          </Text>
        ) : !top ? (
          <Text style={{ color: p.textMuted }}>Aucune équipe</Text>
        ) : (
          <View style={styles.scores}>
            {sorted.map(team => {
              const leading = sorted.length > 1 && started && team.score === top.score;
              return (
                <View key={team.id} style={styles.score}>
                  <View style={[styles.dot, { backgroundColor: team.color }]} />
                  <Text style={[styles.teamName, { color: leading ? p.textStrong : p.text }, leading && styles.bold]} numberOfLines={1}>
                    {team.name}
                  </Text>
                  <Text style={[styles.teamScore, { color: p.textStrong }]}>{team.score}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Pressable>
    </ReanimatedSwipeable>
  );
}

/** Posé sous la ligne : invisible tant qu'elle n'est pas glissée, pour ne rien laisser dépasser. */
function DeleteAction({ progress, name, onPress }: { progress: SharedValue<number>; name: string; onPress: () => void }) {
  const p = usePalette();
  const reveal = useAnimatedStyle(() => ({ opacity: progress.value > 0 ? 1 : 0 }));
  return (
    <Animated.View style={reveal}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Supprimer ${name}`}
        onPress={onPress}
        style={[styles.deleteAction, { backgroundColor: p.danger }]}
      >
        <Icon name="trash" color={p.dangerContrast} />
        <Text style={[styles.deleteText, { color: p.dangerContrast }]}>Supprimer</Text>
      </Pressable>
    </Animated.View>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  const p = usePalette();
  return (
    <View style={styles.empty}>
      <Svg width={180} height={126} viewBox="0 0 200 140">
        <Ellipse cx={100} cy={122} rx={72} ry={10} fill={p.surface} />
        <Rect x={40} y={70} width={36} height={50} rx={10} fill={p.art1} />
        <Rect x={82} y={46} width={36} height={74} rx={10} fill={p.primary} />
        <Rect x={124} y={82} width={36} height={38} rx={10} fill={p.art3} />
      </Svg>
      <Text style={[styles.emptyTitle, { color: p.text }]}>Aucun compteur pour l'instant</Text>
      <Button label="Créer mon premier compteur" icon="plus" onPress={onCreate} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 12, paddingVertical: 12 },
  headerText: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 14, fontWeight: '600' },
  list: { paddingHorizontal: 16, gap: 12 },
  row: { borderRadius: RADIUS.md, borderWidth: 1, borderLeftWidth: 6, padding: 16, gap: 10 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  duration: { fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  scores: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6 },
  score: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  teamName: { flexShrink: 1, fontSize: 15 },
  teamScore: { fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bold: { fontWeight: '700' },
  deleteAction: { flex: 1, width: 104, marginLeft: 8, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', gap: 4 },
  deleteText: { fontSize: 13, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
  },
  pressed: { opacity: 0.75 },
  empty: { alignItems: 'center', gap: 16, paddingTop: 64, paddingHorizontal: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
});
